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

// Never silently fall back to default admin credentials in production
if (process.env.NODE_ENV === 'production') {
  const required = ['ADMIN_USER', 'ADMIN_PASS', 'AUTH_SECRET'];
  const missing = required.filter((key) => !process.env[key] || !process.env[key].trim());
  if (missing.length > 0) {
    throw new Error(
      `Missing required production auth environment variables: ${missing.join(', ')}. Refusing to fall back to default credentials.`
    );
  }
  if (process.env.AUTH_SECRET.trim() === 'change-this-to-a-long-random-secret') {
    throw new Error(
      'AUTH_SECRET is still set to the example placeholder in production. Configure a strong random secret.'
    );
  }
}
