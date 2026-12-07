import crypto from 'crypto';
import { getSupabaseAdmin } from './supabase.js';
import { createOrderLookupToken, verifyOrderLookupToken } from './auth.js';

const CATEGORY_IMAGE_MAP = {
  'Structural & Framing': '/images/cat-structural-moso.jpg',
  'Interior & Architectural': '/images/cat-interior-black.jpg',
  'Scaffolding & Agro': '/images/cat-scaffolding-tonkin.jpg',
  'Panels & Slats': '/images/cat-panels-woven.jpg',
  'Craft & Furniture': '/images/cat-craft-vulgaris.jpg',
};

const PRODUCT_IMAGE_MAP = {
  'moso-structural': '/images/cat-structural-moso.jpg',
  'guadua-heavy': '/images/cat-structural-guadua.jpg',
  'asper-giant': '/images/cat-structural-asper.jpg',
  'kuro-black': '/images/cat-interior-black.jpg',
  'tonkin-cane': '/images/cat-scaffolding-tonkin.jpg',
  'woven-panels': '/images/cat-panels-woven.jpg',
  'tulda-slats': '/images/cat-panels-slats.jpg',
  'vulgaris-craft': '/images/cat-craft-vulgaris.jpg',
};

export function resolveProductImage(product) {
  if (product?.image) return product.image;
  return (
    PRODUCT_IMAGE_MAP[product?.id] ||
    CATEGORY_IMAGE_MAP[product?.category] ||
    '/images/cat-structural-moso.jpg'
  );
}

export function resolveTierPrice(product, quantity) {
  if (!product?.tiers?.length) return 0;
  const sorted = [...product.tiers].sort((a, b) => Number(b.min) - Number(a.min));
  const match = sorted.find((t) => quantity >= Number(t.min));
  return Number(match ? match.price : product.tiers[0].price);
}

export class StoreError extends Error {
  constructor(statusCode, publicMessage) {
    super(publicMessage);
    this.name = 'StoreError';
    this.statusCode = statusCode;
    this.publicMessage = publicMessage;
  }
}

function mapSupabaseError(err, fallbackMessage = 'Database operation failed. Please try again.') {
  const rawMsg = String(err?.message || '');

  if (rawMsg.startsWith('NOT_FOUND:')) {
    return new StoreError(404, rawMsg.slice('NOT_FOUND:'.length).trim() || 'Resource not found.');
  }
  if (rawMsg.startsWith('VALIDATION_ERROR:')) {
    return new StoreError(400, rawMsg.slice('VALIDATION_ERROR:'.length).trim() || 'Invalid request.');
  }
  if (rawMsg.startsWith('INSUFFICIENT_STOCK:')) {
    return new StoreError(400, rawMsg.slice('INSUFFICIENT_STOCK:'.length).trim() || 'Insufficient yard stock.');
  }

  console.error('Supabase store error:', {
    code: err?.code,
    message: rawMsg,
    hint: err?.hint,
  });
  return new StoreError(500, fallbackMessage);
}

function toProductDto(row) {
  if (!row) return null;
  const tiers = Array.isArray(row.tiers)
    ? row.tiers.map((t) => ({
        min: Number(t.min),
        label: String(t.label),
        price: Number(t.price),
      }))
    : [];

  return {
    id: row.id,
    sku: row.sku,
    name: row.name,
    botanicalName: row.botanical_name,
    category: row.category,
    origin: row.origin,
    diameterRange: row.diameter_range,
    wallThickness: row.wall_thickness,
    moistureContent: row.moisture_content,
    lengths: Array.isArray(row.lengths) ? row.lengths : [],
    treatments: Array.isArray(row.treatments) ? row.treatments : [],
    unit: row.unit,
    moq: Number(row.moq),
    stock: Number(row.stock),
    grade: row.grade,
    colorway: row.colorway,
    image: resolveProductImage(row),
    description: row.description,
    tiers,
    active: row.active !== false,
  };
}

function toOrderDto(row) {
  if (!row) return null;
  const rawItems = Array.isArray(row.order_items)
    ? [...row.order_items].sort((a, b) => Number(a.id || 0) - Number(b.id || 0))
    : [];

  return {
    id: row.id,
    createdAt: row.created_at ? new Date(row.created_at).toISOString() : new Date().toISOString(),
    status: row.status,
    buyer: {
      companyName: row.buyer_company_name,
      contactName: row.buyer_contact_name,
      buyerType: row.buyer_type,
      email: row.buyer_email,
      phone: row.buyer_phone || '',
      deliveryAddress: row.delivery_address,
      requestedDate: row.requested_date || '',
      notes: row.buyer_notes || '',
    },
    items: rawItems.map((oi) => ({
      productId: oi.product_id,
      sku: oi.sku,
      name: oi.name,
      length: oi.length,
      treatment: oi.treatment,
      quantity: Number(oi.quantity),
      unitPrice: Number(oi.unit_price),
      lineTotal: Number(oi.line_total),
      unit: oi.unit,
    })),
    subtotal: Number(row.subtotal),
    logisticsEstimate: Number(row.logistics_estimate),
    totalAmount: Number(row.total_amount),
    ownerNotes: row.owner_notes || '',
    reviewedAt: row.reviewed_at ? new Date(row.reviewed_at).toISOString() : null,
    trackingRef: row.tracking_ref || null,
  };
}

function toPublicOrderTrackingDto(row) {
  if (!row) return null;
  return {
    id: row.id,
    status: row.status,
    createdAt: row.created_at ? new Date(row.created_at).toISOString() : null,
    reviewedAt: row.reviewed_at ? new Date(row.reviewed_at).toISOString() : null,
    trackingRef: row.tracking_ref || null,
  };
}

function toIntakeDto(row) {
  if (!row) return null;
  return {
    id: row.id,
    date: row.intake_date,
    growerName: row.grower_name,
    region: row.region,
    productId: row.product_id,
    productName: row.product_name,
    quantity: Number(row.quantity),
    costPerUnit: Number(row.cost_per_unit),
    grade: row.grade,
  };
}

function buildSkuPrefix(name) {
  const cleaned = String(name || '')
    .trim()
    .replace(/[^a-zA-Z0-9]/g, '')
    .toUpperCase();
  return (cleaned || 'BAM').slice(0, 3).padEnd(3, 'X');
}

function buildProductSlug(name) {
  const base = String(name || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 24);
  return base || 'bamboo-lot';
}

export async function listProducts({ includeInactive = false } = {}) {
  const supabase = getSupabaseAdmin();
  let query = supabase.from('products').select('*');

  if (!includeInactive) {
    query = query.eq('active', true);
  }

  const { data, error } = await query
    .order('sort_order', { ascending: true, nullsFirst: true })
    .order('created_at', { ascending: false })
    .order('id', { ascending: true });

  if (error) {
    throw mapSupabaseError(error, 'Unable to load bamboo catalog.');
  }
  return (data || []).map(toProductDto);
}

export async function createProduct(payload) {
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
  } = payload || {};

  if (!name || !category || basePrice === undefined || basePrice === null || basePrice === '') {
    throw new StoreError(400, 'Name, category, and base price are required.');
  }

  const priceNum = Number(basePrice);
  if (!Number.isFinite(priceNum) || priceNum <= 0) {
    throw new StoreError(400, 'Base price must be a valid positive number.');
  }

  const moqNum = Math.max(1, Math.round(Number(moq) || 20));
  const stockNum = Math.max(0, Math.round(Number(stock) || 0));
  const supabase = getSupabaseAdmin();

  const { count, error: countErr } = await supabase
    .from('products')
    .select('id', { count: 'exact', head: true });

  if (countErr) {
    throw mapSupabaseError(countErr, 'Unable to create product.');
  }

  const skuPrefix = buildSkuPrefix(name);
  const slugBase = buildProductSlug(name);
  const startSeq = (count || 0) + 1;

  const baseRow = {
    name: String(name).trim(),
    botanical_name: String(botanicalName || 'Bambusa spp.').trim(),
    category: String(category).trim(),
    origin: String(origin || 'Regional Grower Network').trim(),
    diameter_range: String(diameterRange || '60 – 90 mm').trim(),
    wall_thickness: String(wallThickness || '8 – 12 mm').trim(),
    moisture_content: String(moistureContent || '12% Kiln-Dried').trim(),
    lengths: Array.isArray(lengths) && lengths.length ? lengths : ['3.0m', '6.0m'],
    treatments:
      Array.isArray(treatments) && treatments.length
        ? treatments
        : ['Borate Pressure-Treated', 'Kiln-Dried'],
    unit: String(unit || 'pole').trim(),
    moq: moqNum,
    stock: stockNum,
    grade: String(grade || 'Commercial Grade-A').trim(),
    colorway: colorway || 'golden-honey',
    image: resolveProductImage({ category }),
    description: String(
      description || 'Directly aggregated from certified regional bamboo growers for commercial deployment.'
    ).trim(),
    tiers: [
      { min: moqNum, label: `Lot (${moqNum}+)`, price: Number(priceNum.toFixed(2)) },
      { min: moqNum * 4, label: `Pallet (${moqNum * 4}+)`, price: Number((priceNum * 0.86).toFixed(2)) },
      { min: moqNum * 15, label: `Bulk (${moqNum * 15}+)`, price: Number((priceNum * 0.74).toFixed(2)) },
    ],
    active: true,
    sort_order: null,
  };

  const MAX_ATTEMPTS = 8;
  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt += 1) {
    const idSuffix =
      attempt === 0
        ? Date.now().toString(36).slice(-3)
        : crypto.randomBytes(2).toString('hex');
    const skuNum =
      attempt < 6
        ? String(startSeq + attempt).padStart(2, '0')
        : `${String(startSeq + attempt).padStart(2, '0')}-${crypto.randomBytes(1).toString('hex').toUpperCase()}`;

    const candidate = {
      ...baseRow,
      id: `${slugBase}-${idSuffix}`,
      sku: `KLM-${skuPrefix}-${skuNum}`,
    };

    const { data, error } = await supabase
      .from('products')
      .insert(candidate)
      .select('*')
      .single();

    if (!error) {
      return toProductDto(data);
    }

    // Retry only on unique constraint violation (23505) for concurrent SKU or ID collisions
    if (error.code === '23505' && attempt < MAX_ATTEMPTS - 1) {
      continue;
    }

    throw mapSupabaseError(error, 'Unable to create product.');
  }

  throw new StoreError(500, 'Unable to allocate unique product SKU. Please retry.');
}

export async function updateProduct(id, patch = {}) {
  const { stock, active, basePrice, grade } = patch;
  const supabase = getSupabaseAdmin();

  let parsedStock = null;
  if (stock !== undefined) {
    const num = Number(stock);
    if (!Number.isFinite(num)) {
      throw new StoreError(400, 'Stock must be a valid number.');
    }
    parsedStock = Math.max(0, Math.round(num));
  }

  let parsedBasePrice = null;
  if (basePrice !== undefined) {
    const num = Number(basePrice);
    if (Number.isFinite(num) && num > 0) {
      parsedBasePrice = Number(num.toFixed(2));
    }
  }

  const { data, error } = await supabase.rpc('rpc_update_product', {
    p_id: String(id || '').trim(),
    p_stock: parsedStock,
    p_active: active !== undefined ? Boolean(active) : null,
    p_base_price: parsedBasePrice,
    p_grade: grade !== undefined ? String(grade) : null,
  });

  if (error) {
    throw mapSupabaseError(error, 'Unable to update product.');
  }
  return data;
}

export async function listOrders() {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from('orders')
    .select('*, order_items(*)')
    .order('created_at', { ascending: false })
    .order('id', { referencedTable: 'order_items', ascending: true });

  if (error) {
    throw mapSupabaseError(error, 'Unable to load orders.');
  }
  return (data || []).map(toOrderDto);
}

export async function getOrderByIdForAdmin(id) {
  const trimmed = String(id || '').trim();
  // Reject SQL LIKE wildcards/escapes so .ilike() never matches unintended rows
  if (!trimmed || /[%_*\\]/.test(trimmed)) {
    return null;
  }

  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from('orders')
    .select('*, order_items(*)')
    .ilike('id', trimmed)
    .order('id', { referencedTable: 'order_items', ascending: true })
    .maybeSingle();

  if (error) {
    throw mapSupabaseError(error, 'Unable to look up order.');
  }
  if (!data || String(data.id).toLowerCase() !== trimmed.toLowerCase()) {
    return null;
  }
  return toOrderDto(data);
}

export async function getPublicOrderTracking(id, lookupToken) {
  const trimmed = typeof id === 'string' ? id.trim() : '';
  // Reject SQL LIKE wildcards/escapes so .ilike() never matches unintended rows
  if (!trimmed || /[%_*\\]/.test(trimmed)) {
    return null;
  }
  if (typeof lookupToken !== 'string' || !lookupToken.trim()) {
    return null;
  }

  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from('orders')
    .select('id, status, created_at, reviewed_at, tracking_ref')
    .ilike('id', trimmed)
    .maybeSingle();

  if (error) {
    throw mapSupabaseError(error, 'Unable to look up order.');
  }
  if (!data || String(data.id).toLowerCase() !== trimmed.toLowerCase()) {
    return null;
  }

  const valid = verifyOrderLookupToken(lookupToken, data.id, data.created_at);
  if (!valid) {
    return null;
  }

  return toPublicOrderTrackingDto(data);
}

export async function createOrder({ buyer, items }) {
  if (
    !buyer ||
    typeof buyer !== 'object' ||
    typeof buyer.companyName !== 'string' ||
    typeof buyer.contactName !== 'string' ||
    typeof buyer.email !== 'string' ||
    typeof buyer.deliveryAddress !== 'string' ||
    !buyer.companyName.trim() ||
    !buyer.contactName.trim() ||
    !buyer.email.trim() ||
    !buyer.deliveryAddress.trim()
  ) {
    throw new StoreError(400, 'Please complete all required buyer and delivery fields.');
  }

  if (
    buyer.companyName.length > 200 ||
    buyer.contactName.length > 120 ||
    buyer.email.length > 200 ||
    buyer.deliveryAddress.length > 500 ||
    (typeof buyer.phone === 'string' && buyer.phone.length > 50) ||
    (typeof buyer.notes === 'string' && buyer.notes.length > 1000)
  ) {
    throw new StoreError(400, 'One or more buyer fields exceed maximum allowed length.');
  }

  if (!Array.isArray(items) || items.length === 0 || items.length > 50) {
    throw new StoreError(400, 'Order must contain between 1 and 50 bamboo lots.');
  }

  for (const item of items) {
    if (!item?.productId || typeof item.productId !== 'string') {
      throw new StoreError(400, 'Each order item must specify a valid product.');
    }
    const qty = Number(item.quantity);
    if (!Number.isInteger(qty) || qty < 1) {
      throw new StoreError(400, 'Each order item must specify a valid positive integer quantity.');
    }
  }

  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase.rpc('rpc_create_order', {
    p_buyer: buyer,
    p_items: items,
  });

  if (error) {
    throw mapSupabaseError(error, 'Unable to submit wholesale order.');
  }

  // Read canonical created_at from orders table so HMAC verification matches lookup exactly
  const { data: orderMeta, error: metaError } = await supabase
    .from('orders')
    .select('id, created_at')
    .eq('id', data.id)
    .maybeSingle();

  if (metaError || !orderMeta) {
    throw mapSupabaseError(metaError, 'Order created, but tracking verification metadata could not be loaded.');
  }

  const trackingToken = createOrderLookupToken(orderMeta.id, orderMeta.created_at);
  return {
    ...data,
    trackingToken,
  };
}

export async function decideOrder(id, { status, ownerNotes, trackingRef } = {}) {
  const allowed = ['APPROVED', 'DECLINED', 'DISPATCHED'];
  if (!allowed.includes(status)) {
    throw new StoreError(400, 'Invalid decision status.');
  }

  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase.rpc('rpc_decide_order', {
    p_order_id: String(id || '').trim(),
    p_status: status,
    p_owner_notes: ownerNotes !== undefined ? String(ownerNotes) : null,
    p_tracking_ref: trackingRef !== undefined && trackingRef !== null ? String(trackingRef) : null,
  });

  if (error) {
    throw mapSupabaseError(error, 'Unable to process order decision.');
  }
  return data;
}

export async function listIntakes() {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from('grower_intakes')
    .select('*')
    .order('intake_date', { ascending: false })
    .order('created_at', { ascending: false });

  if (error) {
    throw mapSupabaseError(error, 'Unable to load grower intake ledger.');
  }
  return (data || []).map(toIntakeDto);
}

export async function createIntake({ growerName, region, productId, quantity, costPerUnit } = {}) {
  const qty = Number(quantity);
  const cost = Number(costPerUnit);

  if (!growerName || !String(growerName).trim() || !productId || !Number.isFinite(qty) || qty <= 0) {
    throw new StoreError(400, 'Grower name, bamboo species, and valid quantity are required.');
  }

  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase.rpc('rpc_create_grower_intake', {
    p_grower_name: String(growerName).trim(),
    p_region: String(region || 'Regional Farm').trim(),
    p_product_id: String(productId).trim(),
    p_quantity: Math.round(qty),
    p_cost_per_unit: Number.isFinite(cost) && cost > 0 ? Number(cost.toFixed(2)) : null,
  });

  if (error) {
    throw mapSupabaseError(error, 'Unable to record grower intake.');
  }
  return data;
}
