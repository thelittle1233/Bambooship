import crypto from 'crypto';

const TOKEN_TTL_MS = 1000 * 60 * 60 * 12; // 12 hours

function requireEnv(name) {
  const val = process.env[name];
  if (!val || !val.trim()) {
    throw new Error(`Missing required security environment variable: ${name}`);
  }
  return val;
}

function getAuthSecret() {
  return requireEnv('AUTH_SECRET').trim();
}

function getOrderLookupSecret() {
  return requireEnv('ORDER_LOOKUP_SECRET').trim();
}

function timingSafeEqualString(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string') return false;
  const hashA = crypto.createHash('sha256').update(a, 'utf8').digest();
  const hashB = crypto.createHash('sha256').update(b, 'utf8').digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

export function verifyCredentials(username, password) {
  if (typeof username !== 'string' || typeof password !== 'string') {
    return false;
  }
  const expectedUser = requireEnv('ADMIN_USER').trim();
  const expectedPass = requireEnv('ADMIN_PASS');
  const trimmedUser = username.trim();
  if (!trimmedUser || !password) return false;

  const userOk = timingSafeEqualString(trimmedUser, expectedUser);
  const passOk = timingSafeEqualString(password, expectedPass);
  return userOk && passOk;
}

export function createSessionToken(username) {
  const payload = {
    user: username,
    exp: Date.now() + TOKEN_TTL_MS,
  };
  const encoded = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto
    .createHmac('sha256', getAuthSecret())
    .update(encoded)
    .digest('base64url');
  return `${encoded}.${sig}`;
}

export function verifySessionToken(token) {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 2 || !parts[0] || !parts[1]) return null;
  const [encoded, sig] = parts;

  const expected = crypto
    .createHmac('sha256', getAuthSecret())
    .update(encoded)
    .digest('base64url');

  const sigBuf = Buffer.from(sig, 'utf8');
  const expBuf = Buffer.from(expected, 'utf8');
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }

  try {
    const payload = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8'));
    if (!payload || typeof payload.user !== 'string' || !payload.exp || payload.exp < Date.now()) {
      return null;
    }
    return payload;
  } catch {
    return null;
  }
}

function buildOrderLookupMessage(orderId, createdAt) {
  const normId = typeof orderId === 'string' ? orderId.trim().toUpperCase() : '';
  const ts = createdAt ? Date.parse(createdAt) : NaN;
  if (!normId || Number.isNaN(ts)) {
    return null;
  }
  const normTime = new Date(ts).toISOString();
  return `order-track:v1:${normId}|${normTime}`;
}

/**
 * Generates a stateless 256-bit HMAC-SHA256 order tracking token bound to the
 * order ID and its database creation timestamp.
 */
export function createOrderLookupToken(orderId, createdAt) {
  const message = buildOrderLookupMessage(orderId, createdAt);
  if (!message) {
    throw new Error('Cannot derive order lookup token without valid orderId and createdAt.');
  }
  return crypto
    .createHmac('sha256', getOrderLookupSecret())
    .update(message)
    .digest('base64url');
}

/**
 * Verifies a public order tracking token in constant time against the
 * database-stored order ID and creation timestamp.
 */
export function verifyOrderLookupToken(token, orderId, createdAt) {
  if (typeof token !== 'string') return false;
  const trimmedToken = token.trim();
  if (!/^[A-Za-z0-9_-]{43}$/.test(trimmedToken)) return false;

  const message = buildOrderLookupMessage(orderId, createdAt);
  if (!message) return false;

  const expected = crypto
    .createHmac('sha256', getOrderLookupSecret())
    .update(message)
    .digest('base64url');

  const tokenBuf = Buffer.from(trimmedToken, 'utf8');
  const expectedBuf = Buffer.from(expected, 'utf8');
  if (tokenBuf.length !== expectedBuf.length) return false;
  return crypto.timingSafeEqual(tokenBuf, expectedBuf);
}

export function parseCookies(cookieHeader = '') {
  const result = {};
  if (typeof cookieHeader !== 'string') return result;
  for (const part of cookieHeader.split(';')) {
    const [k, ...rest] = part.trim().split('=');
    if (!k) continue;
    try {
      result[k] = decodeURIComponent(rest.join('='));
    } catch {
      // Ignore malformed cookie encodings
    }
  }
  return result;
}

export function extractToken(req) {
  const auth = req.headers.authorization || '';
  if (auth.startsWith('Bearer ')) {
    return auth.slice(7).trim();
  }
  const cookies = parseCookies(req.headers.cookie || '');
  return cookies.kulm_admin_session || null;
}

export function extractOrderLookupToken(req) {
  const headerToken = req.headers['x-order-token'];
  if (typeof headerToken === 'string' && headerToken.trim()) {
    return headerToken.trim();
  }
  const queryToken = req.query?.token;
  if (typeof queryToken === 'string' && queryToken.trim()) {
    return queryToken.trim();
  }
  return null;
}

export function requireAdmin(req, res, next) {
  const token = extractToken(req);
  const session = verifySessionToken(token);
  if (!session) {
    return res.status(401).json({ error: 'Admin authentication required.' });
  }
  req.adminUser = session.user;
  next();
}
