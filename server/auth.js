import crypto from 'crypto';

const ADMIN_USER = process.env.ADMIN_USER || 'admin';
const ADMIN_PASS = process.env.ADMIN_PASS || 'kulm2026';
const AUTH_SECRET = process.env.AUTH_SECRET || 'kulm-bamboo-hmac-secret-2026';
const TOKEN_TTL_MS = 1000 * 60 * 60 * 12; // 12 hours

export function verifyCredentials(username, password) {
  return (
    String(username || '').trim() === ADMIN_USER &&
    String(password || '') === ADMIN_PASS
  );
}

export function createSessionToken(username) {
  const payload = {
    user: username,
    exp: Date.now() + TOKEN_TTL_MS,
  };
  const encoded = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto
    .createHmac('sha256', AUTH_SECRET)
    .update(encoded)
    .digest('base64url');
  return `${encoded}.${sig}`;
}

export function verifySessionToken(token) {
  if (!token || typeof token !== 'string' || !token.includes('.')) return null;
  const [encoded, sig] = token.split('.');
  const expected = crypto
    .createHmac('sha256', AUTH_SECRET)
    .update(encoded)
    .digest('base64url');

  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }

  try {
    const payload = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8'));
    if (!payload.exp || payload.exp < Date.now()) return null;
    return payload;
  } catch {
    return null;
  }
}

export function parseCookies(cookieHeader = '') {
  const result = {};
  for (const part of cookieHeader.split(';')) {
    const [k, ...rest] = part.trim().split('=');
    if (k) result[k] = decodeURIComponent(rest.join('='));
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

export function requireAdmin(req, res, next) {
  const token = extractToken(req);
  const session = verifySessionToken(token);
  if (!session) {
    return res.status(401).json({ error: 'Admin authentication required.' });
  }
  req.adminUser = session.user;
  next();
}
