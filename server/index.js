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
  getOrderById,
  createOrder,
  decideOrder,
  listIntakes,
  createIntake,
  StoreError,
} from './store.js';
import {
  GEMINI_MODEL,
  isGeminiConfigured,
  specifyBambooProject,
} from './gemini.js';
import {
  verifyCredentials,
  createSessionToken,
  verifySessionToken,
  extractToken,
  requireAdmin,
} from './auth.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3001;

const asyncHandler = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);

app.use(cors());
app.use(express.json());

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'kulm-bamboo-api' });
});

app.get('/api/ai/status', (_req, res) => {
  res.json({
    configured: isGeminiConfigured(),
    model: GEMINI_MODEL,
  });
});

app.post(
  '/api/ai/specify',
  asyncHandler(async (req, res) => {
    const { brief, climate, projectScale, previousInteractionId } = req.body || {};
    if (!brief || typeof brief !== 'string' || brief.trim().length < 8) {
      return res.status(400).json({
        error:
          'Please enter a project brief (at least 8 characters) describing your build or bamboo requirements.',
      });
    }

    try {
      const products = await listProducts({ includeInactive: false });
      const spec = await specifyBambooProject({
        brief,
        climate,
        projectScale,
        previousInteractionId,
        products,
      });
      res.json(spec);
    } catch (err) {
      if (err instanceof StoreError) {
        throw err;
      }
      const status = err.statusCode || err.status || 500;
      console.error('Gemini specifier error:', err?.message || err);
      res.status(status >= 400 && status < 600 ? status : 500).json({
        error:
          status < 500
            ? err?.message || 'Unable to generate specification with Gemini API.'
            : 'Unable to generate specification with Gemini API.',
      });
    }
  })
);

app.get('/api/admin/session', (req, res) => {
  const token = extractToken(req);
  const session = verifySessionToken(token);
  if (!session) {
    return res.json({ authenticated: false });
  }
  res.json({ authenticated: true, username: session.user });
});

app.post('/api/admin/login', (req, res) => {
  const { username, password } = req.body || {};
  if (!verifyCredentials(username, password)) {
    return res.status(401).json({ error: 'Invalid admin username or password.' });
  }
  const token = createSessionToken(username.trim());
  const isHttps = req.secure || req.headers['x-forwarded-proto'] === 'https';
  res.setHeader(
    'Set-Cookie',
    `kulm_admin_session=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${12 * 3600}${isHttps ? '; Secure' : ''}`
  );
  res.json({ authenticated: true, username: username.trim() });
});

app.post('/api/admin/logout', (req, res) => {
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
    const includeInactive = req.query.all === 'true';
    const products = await listProducts({ includeInactive });
    res.json(products);
  })
);

app.post(
  '/api/products',
  requireAdmin,
  asyncHandler(async (req, res) => {
    const newProduct = await createProduct(req.body);
    res.status(201).json(newProduct);
  })
);

app.patch(
  '/api/products/:id',
  requireAdmin,
  asyncHandler(async (req, res) => {
    const product = await updateProduct(req.params.id, req.body);
    res.json(product);
  })
);

app.get(
  '/api/orders',
  requireAdmin,
  asyncHandler(async (_req, res) => {
    const orders = await listOrders();
    res.json(orders);
  })
);

app.get(
  '/api/orders/:id',
  asyncHandler(async (req, res) => {
    const order = await getOrderById(req.params.id);
    if (!order) {
      return res.status(404).json({ error: 'Order reference not found.' });
    }
    res.json(order);
  })
);

app.post(
  '/api/orders',
  asyncHandler(async (req, res) => {
    const { buyer, items } = req.body || {};
    const newOrder = await createOrder({ buyer, items });
    res.status(201).json(newOrder);
  })
);

app.patch(
  '/api/orders/:id/decision',
  requireAdmin,
  asyncHandler(async (req, res) => {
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
    const intakes = await listIntakes();
    res.json(intakes);
  })
);

app.post(
  '/api/intakes',
  requireAdmin,
  asyncHandler(async (req, res) => {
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
