import './env.js';
import express from 'express';
import cors from 'cors';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import {
  listProducts,
  createProduct,
  updateProduct,
  listOrders,
  getOrderByIdForAdmin,
  getPublicOrderTracking,
  createOrder,
  decideOrder,
  listIntakes,
  createIntake,
  StoreError,
} from './store.js';
import {
  verifyCredentials,
  createSessionToken,
  verifySessionToken,
  extractToken,
  extractOrderLookupToken,
  requireAdmin,
} from './auth.js';
import { createRateLimiter } from './rateLimit.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3001;

const asyncHandler = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);

const allowedOrigins = (process.env.CORS_ALLOWED_ORIGINS || '')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);

app.disable('x-powered-by');
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

app.use(['/api/admin', '/api/orders', '/api/intakes'], (_req, res, next) => {
  res.setHeader('Cache-Control', 'no-store');
  next();
});

app.use(
  cors({
    origin: allowedOrigins.length > 0 ? allowedOrigins : false,
    credentials: allowedOrigins.length > 0,
  })
);
app.use(express.json({ limit: '100kb' }));

const adminLoginLimiter = createRateLimiter({
  prefix: 'admin-login',
  maxRequests: 8,
  windowMs: 15 * 60 * 1000,
  message: 'Too many login attempts. Please wait 15 minutes before trying again.',
});

const orderCreateLimiter = createRateLimiter({
  prefix: 'order-create',
  maxRequests: 6,
  windowMs: 10 * 60 * 1000,
  message: 'Too many order submissions. Please wait a few minutes before submitting another order.',
});

const orderLookupLimiter = createRateLimiter({
  prefix: 'order-lookup',
  maxRequests: 30,
  windowMs: 5 * 60 * 1000,
  message: 'Too many order tracking requests. Please wait a few minutes and try again.',
});

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'kulm-bamboo-api' });
});

app.get('/api/admin/session', (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const token = extractToken(req);
  const session = verifySessionToken(token);
  if (!session) {
    return res.json({ authenticated: false });
  }
  res.json({ authenticated: true, username: session.user });
});

app.post('/api/admin/login', adminLoginLimiter, (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const { username, password } = req.body || {};
  if (typeof username !== 'string' || typeof password !== 'string') {
    return res.status(400).json({ error: 'Username and password must be provided as text.' });
  }
  if (!verifyCredentials(username, password)) {
    return res.status(401).json({ error: 'Invalid admin username or password.' });
  }
  const cleanUser = username.trim();
  const token = createSessionToken(cleanUser);
  const isHttps = req.secure || req.headers['x-forwarded-proto'] === 'https';
  res.setHeader(
    'Set-Cookie',
    `kulm_admin_session=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${12 * 3600}${isHttps ? '; Secure' : ''}`
  );
  res.json({ authenticated: true, username: cleanUser });
});

app.post('/api/admin/logout', (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const isHttps = req.secure || req.headers['x-forwarded-proto'] === 'https';
  res.setHeader(
    'Set-Cookie',
    `kulm_admin_session=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${isHttps ? '; Secure' : ''}`
  );
  res.json({ ok: true });
});

app.get(
  '/api/products',
  asyncHandler(async (req, res) => {
    const wantsAll = req.query.all === 'true';
    if (wantsAll) {
      res.setHeader('Cache-Control', 'no-store');
      const session = verifySessionToken(extractToken(req));
      if (!session) {
        return res.status(401).json({
          error: 'Admin authentication required to view inactive products.',
        });
      }
    }
    const products = await listProducts({ includeInactive: wantsAll });
    res.json(products);
  })
);

app.post(
  '/api/products',
  requireAdmin,
  asyncHandler(async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const newProduct = await createProduct(req.body);
    res.status(201).json(newProduct);
  })
);

app.patch(
  '/api/products/:id',
  requireAdmin,
  asyncHandler(async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const product = await updateProduct(req.params.id, req.body);
    res.json(product);
  })
);

app.get(
  '/api/orders',
  requireAdmin,
  asyncHandler(async (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const orders = await listOrders();
    res.json(orders);
  })
);

app.get(
  '/api/orders/:id',
  (req, res, next) => {
    const session = verifySessionToken(extractToken(req));
    if (session) {
      req.adminUser = session.user;
      return next();
    }
    return orderLookupLimiter(req, res, next);
  },
  asyncHandler(async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');

    if (req.adminUser) {
      const order = await getOrderByIdForAdmin(req.params.id);
      if (!order) {
        return res.status(404).json({ error: 'Order reference not found.' });
      }
      return res.json(order);
    }

    const lookupToken = extractOrderLookupToken(req);
    if (!lookupToken) {
      return res.status(401).json({
        error: 'A valid tracking token is required to look up this order.',
      });
    }

    const publicOrder = await getPublicOrderTracking(req.params.id, lookupToken);
    if (!publicOrder) {
      return res.status(404).json({
        error: 'Order reference or tracking token is invalid.',
      });
    }
    return res.json(publicOrder);
  })
);

app.post(
  '/api/orders',
  orderCreateLimiter,
  asyncHandler(async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const { buyer, items } = req.body || {};
    const newOrder = await createOrder({ buyer, items });
    res.status(201).json(newOrder);
  })
);

app.patch(
  '/api/orders/:id/decision',
  requireAdmin,
  asyncHandler(async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const { status, ownerNotes, trackingRef } = req.body || {};
    const result = await decideOrder(req.params.id, {
      status,
      ownerNotes,
      trackingRef,
    });
    res.json(result);
  })
);

app.get(
  '/api/intakes',
  requireAdmin,
  asyncHandler(async (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const intakes = await listIntakes();
    res.json(intakes);
  })
);

app.post(
  '/api/intakes',
  requireAdmin,
  asyncHandler(async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const result = await createIntake(req.body);
    res.status(201).json(result);
  })
);

// Serve built production frontend if dist exists (non-Vercel standalone Node mode)
const distPath = path.join(__dirname, '..', 'dist');
if (!process.env.VERCEL && fs.existsSync(distPath)) {
  app.use(express.static(distPath));
  app.get('*', (_req, res) => {
    res.sendFile(path.join(distPath, 'index.html'));
  });
}

// Express 4 global error handler — never leak raw Postgres/Supabase errors
app.use((err, _req, res, _next) => {
  if (err?.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Invalid JSON request body.' });
  }

  if (err instanceof StoreError) {
    return res.status(err.statusCode).json({ error: err.publicMessage });
  }

  console.error('Unhandled API error:', err?.message || err);
  return res.status(500).json({ error: 'Internal server error.' });
});

if (!process.env.VERCEL) {
  app.listen(PORT, () => {
    console.log(`KULM Bamboo API running on http://localhost:${PORT}`);
  });
}

export default app;
