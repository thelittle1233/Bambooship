import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.join(__dirname, '..');

function loadEnvFile(filePath) {
  if (!fs.existsSync(filePath)) return;
  const raw = fs.readFileSync(filePath, 'utf8');
  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eqIdx = trimmed.indexOf('=');
    if (eqIdx === -1) continue;
    const key = trimmed.slice(0, eqIdx).trim();
    if (!key || Object.prototype.hasOwnProperty.call(process.env, key)) continue;

    let value = trimmed.slice(eqIdx + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    process.env[key] = value;
  }
}

// Load .env.local first, then .env (without overwriting existing OS env vars)
loadEnvFile(path.join(ROOT_DIR, '.env.local'));
loadEnvFile(path.join(ROOT_DIR, '.env'));

export function isProductionRuntime() {
  return process.env.NODE_ENV === 'production' || Boolean(process.env.VERCEL);
}

const WEAK_PASSWORDS = new Set([
  'kulm2026',
  'admin',
  'admin123',
  'password',
  'password123',
  '123456',
  '12345678',
  'changeme',
  'secret',
  'test',
]);

const WEAK_SECRETS = new Set([
  'change-this-to-a-long-random-secret',
  'kulm-bamboo-hmac-secret-2026',
  'changeme',
  'secret',
]);

export function validateSecurityEnv() {
  const required = ['ADMIN_USER', 'ADMIN_PASS', 'AUTH_SECRET', 'ORDER_LOOKUP_SECRET'];
  const missing = required.filter((key) => !process.env[key] || !process.env[key].trim());
  if (missing.length > 0) {
    throw new Error(
      `Missing required security environment variables: ${missing.join(', ')}. Refusing to fall back to default credentials.`
    );
  }

  const adminUser = process.env.ADMIN_USER.trim();
  const adminPass = process.env.ADMIN_PASS;
  const authSecret = process.env.AUTH_SECRET.trim();
  const orderLookupSecret = process.env.ORDER_LOOKUP_SECRET.trim();

  if (WEAK_PASSWORDS.has(adminPass.trim().toLowerCase())) {
    throw new Error(
      'ADMIN_PASS is set to a known weak or default password. Configure a strong unique password.'
    );
  }

  if (WEAK_SECRETS.has(authSecret.toLowerCase())) {
    throw new Error(
      'AUTH_SECRET is set to a placeholder or weak default secret. Configure a strong random secret.'
    );
  }

  if (WEAK_SECRETS.has(orderLookupSecret.toLowerCase())) {
    throw new Error(
      'ORDER_LOOKUP_SECRET is set to a placeholder or weak default secret. Configure a strong random secret.'
    );
  }

  if (authSecret === orderLookupSecret) {
    throw new Error(
      'ORDER_LOOKUP_SECRET must be distinct from AUTH_SECRET.'
    );
  }

  if (isProductionRuntime()) {
    if (adminUser.length < 3) {
      throw new Error('ADMIN_USER must be at least 3 characters in production.');
    }
    if (adminPass.length < 12) {
      throw new Error('ADMIN_PASS must be at least 12 characters in production.');
    }
    if (authSecret.length < 32) {
      throw new Error('AUTH_SECRET must be at least 32 characters in production.');
    }
    if (orderLookupSecret.length < 32) {
      throw new Error('ORDER_LOOKUP_SECRET must be at least 32 characters in production.');
    }
  }
}

validateSecurityEnv();
