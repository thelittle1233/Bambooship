import express from 'express';
import cors from 'cors';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { readStore, writeStore, resolveTierPrice, resolveProductImage } from './store.js';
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

app.use(cors());
app.use(express.json());

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'kulm-bamboo-api' });
});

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
  res.setHeader(
    'Set-Cookie',
    `kulm_admin_session=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${12 * 3600}`
  );
  res.json({ authenticated: true, username: username.trim() });
});

app.post('/api/admin/logout', (_req, res) => {
  res.setHeader(
    'Set-Cookie',
    'kulm_admin_session=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0'
  );
  res.json({ ok: true });
});

app.get('/api/products', (req, res) => {
  const store = readStore();
  const includeInactive = req.query.all === 'true';
  const products = includeInactive
    ? store.products
    : store.products.filter((p) => p.active !== false);
  res.json(products);
});

app.post('/api/products', requireAdmin, (req, res) => {
  const {
    name,
    botanicalName,
    category,
    origin,
    diameterRange,
    wallThickness,
    moistureContent,
    lengths,
    treatments,
    unit,
    moq,
    stock,
    grade,
    colorway,
    description,
    basePrice,
  } = req.body;

  if (!name || !category || !basePrice) {
    return res.status(400).json({ error: 'Name, category, and base price are required.' });
  }

  const store = readStore();
  const id = `${name.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 24)}-${Date.now().toString(36).slice(-3)}`;
  const sku = `KLM-${name.slice(0, 3).toUpperCase()}-${String(store.products.length + 1).padStart(2, '0')}`;
  const priceNum = Number(basePrice);
  const moqNum = Math.max(1, Number(moq) || 20);

  const newProduct = {
    id,
    sku,
    name: name.trim(),
    botanicalName: (botanicalName || 'Bambusa spp.').trim(),
    category,
    origin: (origin || 'Regional Grower Network').trim(),
    diameterRange: (diameterRange || '60 – 90 mm').trim(),
    wallThickness: (wallThickness || '8 – 12 mm').trim(),
    moistureContent: (moistureContent || '12% Kiln-Dried').trim(),
    lengths: Array.isArray(lengths) && lengths.length ? lengths : ['3.0m', '6.0m'],
    treatments:
      Array.isArray(treatments) && treatments.length
        ? treatments
        : ['Borate Pressure-Treated', 'Kiln-Dried'],
    unit: (unit || 'pole').trim(),
    moq: moqNum,
    stock: Math.max(0, Number(stock) || 0),
    grade: (grade || 'Commercial Grade-A').trim(),
    colorway: colorway || 'golden-honey',
    image: resolveProductImage({ category }),
    description:
      (description || 'Directly aggregated from certified regional bamboo growers for commercial deployment.').trim(),
    tiers: [
      { min: moqNum, label: `Lot (${moqNum}+)`, price: Number(priceNum.toFixed(2)) },
      { min: moqNum * 4, label: `Pallet (${moqNum * 4}+)`, price: Number((priceNum * 0.86).toFixed(2)) },
      { min: moqNum * 15, label: `Bulk (${moqNum * 15}+)`, price: Number((priceNum * 0.74).toFixed(2)) },
    ],
    active: true,
  };

  store.products.unshift(newProduct);
  writeStore(store);
  res.status(201).json(newProduct);
});

app.patch('/api/products/:id', requireAdmin, (req, res) => {
  const store = readStore();
  const idx = store.products.findIndex((p) => p.id === req.params.id);
  if (idx === -1) {
    return res.status(404).json({ error: 'Product not found' });
  }

  const product = store.products[idx];
  const { stock, active, basePrice, grade } = req.body;

  if (stock !== undefined) product.stock = Math.max(0, Number(stock));
  if (active !== undefined) product.active = Boolean(active);
  if (grade !== undefined) product.grade = String(grade);
  if (basePrice !== undefined && Number(basePrice) > 0) {
    const p = Number(basePrice);
    const ratio = p / product.tiers[0].price;
    product.tiers = product.tiers.map((t) => ({
      ...t,
      price: Number((t.price * ratio).toFixed(2)),
    }));
  }

  store.products[idx] = product;
  writeStore(store);
  res.json(product);
});

app.get('/api/orders', requireAdmin, (_req, res) => {
  const store = readStore();
  const sorted = [...store.orders].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
  res.json(sorted);
});

app.get('/api/orders/:id', (req, res) => {
  const store = readStore();
  const order = store.orders.find(
    (o) => o.id.toLowerCase() === req.params.id.trim().toLowerCase()
  );
  if (!order) {
    return res.status(404).json({ error: 'Order reference not found.' });
  }
  res.json(order);
});

app.post('/api/orders', (req, res) => {
  const { buyer, items } = req.body;
  if (!buyer?.companyName || !buyer?.contactName || !buyer?.email || !buyer?.deliveryAddress) {
    return res.status(400).json({ error: 'Please complete all required buyer and delivery fields.' });
  }
  if (!Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ error: 'Order must contain at least one bamboo lot.' });
  }

  const store = readStore();
  const verifiedItems = [];

  for (const item of items) {
    const product = store.products.find((p) => p.id === item.productId);
    if (!product) {
      return res.status(400).json({ error: `Unknown product ${item.productId}` });
    }
    const qty = Number(item.quantity);
    if (!Number.isFinite(qty) || qty < product.moq) {
      return res.status(400).json({
        error: `${product.name} requires a minimum order of ${product.moq} ${product.unit}s.`,
      });
    }
    if (qty > product.stock) {
      return res.status(400).json({
        error: `Requested ${qty} ${product.unit}s of ${product.name} exceeds current yard stock (${product.stock}).`,
      });
    }
    const unitPrice = resolveTierPrice(product, qty);
    const lineTotal = Number((unitPrice * qty).toFixed(2));
    verifiedItems.push({
      productId: product.id,
      sku: product.sku,
      name: product.name,
      length: item.length || product.lengths[0],
      treatment: item.treatment || product.treatments[0],
      quantity: qty,
      unitPrice,
      lineTotal,
      unit: product.unit,
    });
  }

  const subtotal = Number(
    verifiedItems.reduce((sum, i) => sum + i.lineTotal, 0).toFixed(2)
  );
  const logisticsEstimate = Number(Math.max(95, Math.min(850, subtotal * 0.065)).toFixed(2));
  const totalAmount = Number((subtotal + logisticsEstimate).toFixed(2));

  const nextNum = 2600 + store.orders.length + 1;
  const newOrder = {
    id: `KLM-${nextNum}`,
    createdAt: new Date().toISOString(),
    status: 'PENDING_APPROVAL',
    buyer: {
      companyName: buyer.companyName.trim(),
      contactName: buyer.contactName.trim(),
      buyerType: (buyer.buyerType || 'Commercial Buyer').trim(),
      email: buyer.email.trim(),
      phone: (buyer.phone || '').trim(),
      deliveryAddress: buyer.deliveryAddress.trim(),
      requestedDate: buyer.requestedDate || '',
      notes: (buyer.notes || '').trim(),
    },
    items: verifiedItems,
    subtotal,
    logisticsEstimate,
    totalAmount,
    ownerNotes: '',
    reviewedAt: null,
    trackingRef: null,
  };

  store.orders.unshift(newOrder);
  writeStore(store);
  res.status(201).json(newOrder);
});

app.patch('/api/orders/:id/decision', requireAdmin, (req, res) => {
  const { status, ownerNotes, trackingRef } = req.body;
  const allowed = ['APPROVED', 'DECLINED', 'DISPATCHED'];
  if (!allowed.includes(status)) {
    return res.status(400).json({ error: 'Invalid decision status.' });
  }

  const store = readStore();
  const orderIdx = store.orders.findIndex((o) => o.id === req.params.id);
  if (orderIdx === -1) {
    return res.status(404).json({ error: 'Order not found.' });
  }

  const order = store.orders[orderIdx];
  const prevStatus = order.status;

  // Deduct stock when transitioning from PENDING_APPROVAL or DECLINED to APPROVED
  if (status === 'APPROVED' && prevStatus !== 'APPROVED' && prevStatus !== 'DISPATCHED') {
    for (const item of order.items) {
      const prod = store.products.find((p) => p.id === item.productId);
      if (!prod || prod.stock < item.quantity) {
        return res.status(400).json({
          error: `Insufficient yard stock for ${item.name}. Available: ${prod ? prod.stock : 0}.`,
        });
      }
    }
    for (const item of order.items) {
      const prod = store.products.find((p) => p.id === item.productId);
      prod.stock -= item.quantity;
    }
  }

  // Restore stock if an already-approved order is declined
  if (status === 'DECLINED' && (prevStatus === 'APPROVED' || prevStatus === 'DISPATCHED')) {
    for (const item of order.items) {
      const prod = store.products.find((p) => p.id === item.productId);
      if (prod) prod.stock += item.quantity;
    }
  }

  order.status = status;
  order.ownerNotes = ownerNotes !== undefined ? String(ownerNotes).trim() : order.ownerNotes;
  order.reviewedAt = new Date().toISOString();
  if (status === 'APPROVED' && !order.trackingRef) {
    order.trackingRef = trackingRef || `TRK-${order.id}-${Math.floor(100 + Math.random() * 900)}`;
  }
  if (status === 'DISPATCHED') {
    order.trackingRef = trackingRef || order.trackingRef || `TRK-${order.id}-DSP`;
  }

  store.orders[orderIdx] = order;
  writeStore(store);
  res.json({ order, products: store.products });
});

app.get('/api/intakes', requireAdmin, (_req, res) => {
  const store = readStore();
  res.json(store.growerIntakes);
});

app.post('/api/intakes', requireAdmin, (req, res) => {
  const { growerName, region, productId, quantity, costPerUnit } = req.body;
  const qty = Number(quantity);
  const cost = Number(costPerUnit);

  if (!growerName || !productId || !Number.isFinite(qty) || qty <= 0) {
    return res.status(400).json({ error: 'Grower name, bamboo species, and valid quantity are required.' });
  }

  const store = readStore();
  const product = store.products.find((p) => p.id === productId);
  if (!product) {
    return res.status(404).json({ error: 'Selected bamboo species not found.' });
  }

  product.stock += qty;

  const intake = {
    id: `INT-${905 + store.growerIntakes.length}`,
    date: new Date().toISOString().slice(0, 10),
    growerName: growerName.trim(),
    region: (region || 'Regional Farm').trim(),
    productId: product.id,
    productName: product.name,
    quantity: qty,
    costPerUnit: Number.isFinite(cost) && cost > 0 ? Number(cost.toFixed(2)) : Number((product.tiers[0].price * 0.5).toFixed(2)),
    grade: product.grade,
  };

  store.growerIntakes.unshift(intake);
  writeStore(store);
  res.status(201).json({ intake, product });
});

// Serve built production frontend if dist exists
const distPath = path.join(__dirname, '..', 'dist');
if (fs.existsSync(distPath)) {
  app.use(express.static(distPath));
  app.get('*', (_req, res) => {
    res.sendFile(path.join(distPath, 'index.html'));
  });
}

app.listen(PORT, () => {
  console.log(`KULM Bamboo API running on http://localhost:${PORT}`);
});
