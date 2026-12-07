import crypto from 'crypto';
import net from 'net';
import { isProductionRuntime } from './env.js';

const memoryStore = new Map();
let warnedInMemoryFallback = false;

function normalizeIp(raw) {
  if (typeof raw !== 'string') return '';
  let ip = raw.trim();
  if (!ip) return '';

  // Strip IPv4-mapped IPv6 prefix
  if (ip.startsWith('::ffff:')) {
    ip = ip.slice(7);
  }

  // Strip port if IPv4:port (not IPv6)
  if (/^\d{1,3}(?:\.\d{1,3}){3}:\d+$/.test(ip)) {
    ip = ip.slice(0, ip.lastIndexOf(':'));
  }

  return net.isIP(ip) !== 0 ? ip : '';
}

/**
 * Extracts and validates the client IP address carefully without trusting
 * client-spoofable forwarding headers outside Vercel or configured proxies.
 */
export function extractClientIp(req) {
  const onVercel = Boolean(process.env.VERCEL);

  if (onVercel) {
    // Vercel sets x-vercel-forwarded-for and x-real-ip at the edge
    const vercelHeader = req.headers['x-vercel-forwarded-for'];
    if (typeof vercelHeader === 'string') {
      const first = vercelHeader.split(',')[0];
      const valid = normalizeIp(first);
      if (valid) return valid;
    }

    const realIp = normalizeIp(req.headers['x-real-ip']);
    if (realIp) return realIp;

    // Fallback to rightmost valid IP in x-forwarded-for (appended by edge proxy)
    const xff = req.headers['x-forwarded-for'];
    if (typeof xff === 'string') {
      const parts = xff.split(',').map((p) => p.trim()).filter(Boolean);
      for (let i = parts.length - 1; i >= 0; i -= 1) {
        const valid = normalizeIp(parts[i]);
        if (valid) return valid;
      }
    }
  } else if (req.app?.get('trust proxy')) {
    const valid = normalizeIp(req.ip);
    if (valid) return valid;
  }

  const socketIp = normalizeIp(req.socket?.remoteAddress || req.ip || '');
  return socketIp || null;
}

function getUpstashConfig() {
  const url = (
    process.env.UPSTASH_REDIS_REST_URL ||
    process.env.KV_REST_API_URL ||
    ''
  ).trim().replace(/\/+$/, '');
  const token = (
    process.env.UPSTASH_REDIS_REST_TOKEN ||
    process.env.KV_REST_API_TOKEN ||
    ''
  ).trim();

  if (!url || !token) return null;
  return { url, token };
}

const RATE_LIMIT_LUA_SCRIPT = `
local current = redis.call('INCR', KEYS[1])
local pttl = redis.call('PTTL', KEYS[1])
if pttl < 0 then
  redis.call('PEXPIRE', KEYS[1], tonumber(ARGV[1]))
  pttl = tonumber(ARGV[1])
end
return { current, pttl }
`.trim();

async function checkUpstashLimit(config, key, maxRequests, windowMs) {
  const response = await fetch(`${config.url}/pipeline`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${config.token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify([
      ['EVAL', RATE_LIMIT_LUA_SCRIPT, '1', key, String(windowMs)],
    ]),
    signal: AbortSignal.timeout(3000),
  });

  if (!response.ok) {
    throw new Error(`Upstash Redis HTTP ${response.status}`);
  }

  const results = await response.json();
  if (!Array.isArray(results) || results.length < 1) {
    throw new Error('Unexpected Upstash Redis EVAL response.');
  }

  if (results[0]?.error) {
    throw new Error(`Upstash Redis command error: ${results[0].error}`);
  }

  const tuple = results[0]?.result;
  if (!Array.isArray(tuple) || tuple.length < 2) {
    throw new Error('Invalid Lua rate-limit result from Upstash Redis.');
  }

  const count = Number(tuple[0]);
  const ttlMs = Number(tuple[1]);
  if (!Number.isFinite(count) || !Number.isFinite(ttlMs) || ttlMs < 0) {
    throw new Error('Invalid counter or TTL returned by Upstash Redis.');
  }

  return {
    count,
    remaining: Math.max(0, maxRequests - count),
    resetSeconds: Math.max(1, Math.ceil(ttlMs / 1000)),
  };
}

function checkMemoryLimit(key, maxRequests, windowMs) {
  const now = Date.now();
  const entry = memoryStore.get(key);

  if (!entry || entry.expiresAt <= now) {
    memoryStore.set(key, { count: 1, expiresAt: now + windowMs });
    // Opportunistic cleanup to keep map bounded in dev
    if (memoryStore.size > 1000) {
      for (const [k, v] of memoryStore.entries()) {
        if (v.expiresAt <= now) memoryStore.delete(k);
      }
    }
    return {
      count: 1,
      remaining: Math.max(0, maxRequests - 1),
      resetSeconds: Math.ceil(windowMs / 1000),
    };
  }

  entry.count += 1;
  return {
    count: entry.count,
    remaining: Math.max(0, maxRequests - entry.count),
    resetSeconds: Math.max(1, Math.ceil((entry.expiresAt - now) / 1000)),
  };
}

/**
 * Creates an Express rate-limiting middleware backed by Upstash Redis REST.
 * - Production: NEVER falls back to in-memory; fails closed (503) if Redis is
 *   missing or unreachable.
 * - Local development: falls back to an in-memory fixed window with a warning.
 */
export function createRateLimiter({
  prefix,
  maxRequests,
  windowMs,
  message = 'Too many requests. Please wait before trying again.',
}) {
  return async function rateLimitMiddleware(req, res, next) {
    const clientIp = extractClientIp(req);
    if (!clientIp) {
      if (isProductionRuntime()) {
        return res.status(400).json({ error: 'Unable to verify client address.' });
      }
    }

    const ipBucket = clientIp
      ? crypto.createHash('sha256').update(clientIp).digest('hex').slice(0, 24)
      : 'local-unknown';
    const key = `kulm:rl:${prefix}:${ipBucket}`;

    const upstash = getUpstashConfig();
    const isProd = isProductionRuntime();

    let status;
    if (upstash) {
      try {
        status = await checkUpstashLimit(upstash, key, maxRequests, windowMs);
      } catch (err) {
        console.error(`Rate limiter backend error (${prefix}):`, err?.message || err);
        if (isProd) {
          return res.status(503).json({
            error: 'Rate-limiting protection is temporarily unavailable. Please try again shortly.',
          });
        }
        if (!warnedInMemoryFallback) {
          console.warn(
            '[rateLimit] Upstash Redis unreachable in local development; using in-memory fallback.'
          );
          warnedInMemoryFallback = true;
        }
        status = checkMemoryLimit(key, maxRequests, windowMs);
      }
    } else {
      if (isProd) {
        console.error(
          `Rate limiter misconfigured in production (${prefix}): missing UPSTASH_REDIS_REST_URL/UPSTASH_REDIS_REST_TOKEN.`
        );
        return res.status(503).json({
          error: 'Rate-limiting protection is unavailable. Please try again later.',
        });
      }
      if (!warnedInMemoryFallback) {
        console.warn(
          '[rateLimit] UPSTASH_REDIS_REST_URL / UPSTASH_REDIS_REST_TOKEN not configured. Using in-memory rate-limit fallback for local development only.'
        );
        warnedInMemoryFallback = true;
      }
      status = checkMemoryLimit(key, maxRequests, windowMs);
    }

    res.setHeader('X-RateLimit-Limit', String(maxRequests));
    res.setHeader('X-RateLimit-Remaining', String(status.remaining));
    res.setHeader('X-RateLimit-Reset', String(status.resetSeconds));

    if (status.count > maxRequests) {
      res.setHeader('Retry-After', String(status.resetSeconds));
      return res.status(429).json({ error: message });
    }

    return next();
  };
}
