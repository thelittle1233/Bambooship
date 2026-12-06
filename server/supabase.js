import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { createClient } from '@supabase/supabase-js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.join(__dirname, '..');

function readEnvFileKey(filePath, keyName) {
  if (!fs.existsSync(filePath)) return '';
  const raw = fs.readFileSync(filePath, 'utf8');
  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eqIdx = trimmed.indexOf('=');
    if (eqIdx === -1) continue;
    const k = trimmed.slice(0, eqIdx).trim();
    if (k !== keyName) continue;
    let v = trimmed.slice(eqIdx + 1).trim();
    if (
      (v.startsWith('"') && v.endsWith('"')) ||
      (v.startsWith("'") && v.endsWith("'"))
    ) {
      v = v.slice(1, -1);
    }
    return v;
  }
  return '';
}

function resolveEnvVar(keyNames) {
  for (const key of keyNames) {
    if (process.env[key]) return process.env[key].trim();
  }
  for (const fileName of ['.env.local', '.env']) {
    const filePath = path.join(ROOT_DIR, fileName);
    for (const key of keyNames) {
      const val = readEnvFileKey(filePath, key);
      if (val) return val;
    }
  }
  return '';
}

/**
 * Resolves the Supabase Project URL for server-side use.
 * Never reads VITE_* variables.
 */
export function getSupabaseUrl() {
  return resolveEnvVar(['SUPABASE_URL', 'NEXT_PUBLIC_SUPABASE_URL']);
}

/**
 * Resolves the server-side Supabase privileged key (service role or secret key).
 * Intentionally rejects VITE_* and publishable/anon keys.
 */
export function getSupabaseServiceKey() {
  return resolveEnvVar(['SUPABASE_SERVICE_ROLE_KEY', 'SUPABASE_SECRET_KEY']);
}

export function getSupabaseServerConfigStatus() {
  const url = getSupabaseUrl();
  const serviceKey = getSupabaseServiceKey();
  return {
    configured: Boolean(url && serviceKey),
    hasUrl: Boolean(url),
    hasServiceKey: Boolean(serviceKey),
  };
}

let cachedAdminClient = null;

/**
 * Returns a singleton server-side Supabase client using the privileged service key.
 * Throws a descriptive error if SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY is missing.
 */
export function getSupabaseAdmin() {
  if (cachedAdminClient) return cachedAdminClient;

  const url = getSupabaseUrl();
  const serviceKey = getSupabaseServiceKey();

  if (!url) {
    throw new Error(
      'Missing SUPABASE_URL (or NEXT_PUBLIC_SUPABASE_URL) in environment or .env.local.'
    );
  }
  if (!serviceKey) {
    throw new Error(
      'Missing SUPABASE_SERVICE_ROLE_KEY (or SUPABASE_SECRET_KEY) in environment or .env.local. Server operations require a server-only key and must never use a publishable or VITE_ key.'
    );
  }
  if (serviceKey.startsWith('sb_publishable_')) {
    throw new Error(
      'Refusing to initialize server Supabase client with a publishable key. Configure SUPABASE_SERVICE_ROLE_KEY or SUPABASE_SECRET_KEY.'
    );
  }
  if (serviceKey.startsWith('eyJ')) {
    const parts = serviceKey.split('.');
    if (parts.length !== 3) {
      throw new Error(
        'Invalid JWT format in SUPABASE_SERVICE_ROLE_KEY. Configure a valid server service_role key.'
      );
    }
    let payload;
    try {
      payload = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8'));
    } catch {
      throw new Error(
        'Unable to decode JWT payload for SUPABASE_SERVICE_ROLE_KEY.'
      );
    }
    if (payload?.role !== 'service_role') {
      throw new Error(
        `Refusing to initialize server Supabase client with JWT role "${payload?.role || 'unknown'}". Role must be "service_role".`
      );
    }
  }

  cachedAdminClient = createClient(url, serviceKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });

  return cachedAdminClient;
}
