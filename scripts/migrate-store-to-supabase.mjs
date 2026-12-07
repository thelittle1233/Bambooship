import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { getSupabaseAdmin, getSupabaseServerConfigStatus } from '../server/supabase.js';
import { resolveProductImage } from '../server/store.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.join(__dirname, '..');
const STORE_PATH = path.join(ROOT_DIR, 'server', 'data', 'store.json');

const DRY_RUN = process.argv.includes('--dry-run');
const FORCE_OVERWRITE = process.argv.includes('--force-overwrite');

function isValidIsoDateString(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [y, m, d] = value.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return (
    dt.getUTCFullYear() === y &&
    dt.getUTCMonth() === m - 1 &&
    dt.getUTCDate() === d
  );
}

function loadJsonStore() {
  if (!fs.existsSync(STORE_PATH)) {
    throw new Error(`Store file not found at ${STORE_PATH}`);
  }
  const raw = fs.readFileSync(STORE_PATH, 'utf8').replace(/^\uFEFF/, '');
  const parsed = JSON.parse(raw);

  return {
    products: Array.isArray(parsed.products) ? parsed.products : [],
    orders: Array.isArray(parsed.orders) ? parsed.orders : [],
    growerIntakes: Array.isArray(parsed.growerIntakes) ? parsed.growerIntakes : [],
  };
}

function validateAndTransform(data) {
  const productIds = new Set();
  const productRows = data.products.map((p, idx) => {
    if (!p.id || !p.sku || !p.name) {
      throw new Error(`Invalid product at index ${idx}: id, sku, and name are required.`);
    }
    if (!Array.isArray(p.tiers) || p.tiers.length < 1) {
      throw new Error(`Invalid product "${p.id}": tiers must contain at least one pricing tier.`);
    }
    for (const [tierIdx, t] of p.tiers.entries()) {
      const minNum = Number(t?.min);
      const priceNum = Number(t?.price);
      if (!Number.isFinite(minNum) || minNum < 1 || !Number.isFinite(priceNum) || priceNum < 0) {
        throw new Error(`Invalid product "${p.id}" tier[${tierIdx}]: invalid min or price.`);
      }
    }
    const moq = Number(p.moq);
    const stock = Number(p.stock);
    if (!Number.isInteger(moq) || moq < 1) {
      throw new Error(`Invalid product "${p.id}": moq must be a positive integer.`);
    }
    if (!Number.isInteger(stock) || stock < 0) {
      throw new Error(`Invalid product "${p.id}": stock must be a non-negative integer.`);
    }

    productIds.add(p.id);
    return {
      id: p.id,
      sku: p.sku,
      name: p.name,
      botanical_name: p.botanicalName || 'Bambusa spp.',
      category: p.category,
      origin: p.origin || 'Regional Grower Network',
      diameter_range: p.diameterRange || '60 – 90 mm',
      wall_thickness: p.wallThickness || '8 – 12 mm',
      moisture_content: p.moistureContent || '12% Kiln-Dried',
      lengths: Array.isArray(p.lengths) ? p.lengths : ['3.0m', '6.0m'],
      treatments: Array.isArray(p.treatments)
        ? p.treatments
        : ['Borate Pressure-Treated', 'Kiln-Dried'],
      unit: p.unit || 'pole',
      moq,
      stock,
      grade: p.grade || 'Commercial Grade-A',
      colorway: p.colorway || 'golden-honey',
      image: resolveProductImage(p),
      description: p.description || '',
      tiers: p.tiers,
      active: p.active !== false,
      sort_order: idx,
    };
  });

  const orderRows = [];
  const orderItemsByOrderId = new Map();

  for (const [idx, o] of data.orders.entries()) {
    if (!o.id) {
      throw new Error(`Invalid order at index ${idx}: missing id.`);
    }
    const buyer = o.buyer || {};
    const rawRequestedDate =
      typeof buyer.requestedDate === 'string' ? buyer.requestedDate.trim() : '';
    if (rawRequestedDate && !isValidIsoDateString(rawRequestedDate)) {
      throw new Error(
        `Invalid order "${o.id}": requestedDate "${rawRequestedDate}" is not a valid YYYY-MM-DD date.`
      );
    }

    const items = Array.isArray(o.items) ? o.items : [];
    if (items.length === 0) {
      throw new Error(`Invalid order "${o.id}": items must be non-empty.`);
    }

    orderRows.push({
      id: o.id,
      created_at: o.createdAt || new Date().toISOString(),
      status: o.status || 'PENDING_APPROVAL',
      buyer_company_name: buyer.companyName || '',
      buyer_contact_name: buyer.contactName || '',
      buyer_type: buyer.buyerType || 'Commercial Buyer',
      buyer_email: buyer.email || '',
      buyer_phone: buyer.phone || '',
      delivery_address: buyer.deliveryAddress || '',
      requested_date: rawRequestedDate || null,
      buyer_notes: buyer.notes || '',
      subtotal: Number(o.subtotal || 0),
      logistics_estimate: Number(o.logisticsEstimate || 0),
      total_amount: Number(o.totalAmount || 0),
      owner_notes: o.ownerNotes || '',
      reviewed_at: o.reviewedAt || null,
      tracking_ref: o.trackingRef || null,
    });

    const mappedItems = items.map((item, itemIdx) => {
      if (!productIds.has(item.productId)) {
        throw new Error(
          `Order ${o.id} item[${itemIdx}] references unknown productId "${item.productId}".`
        );
      }
      const quantity = Number(item.quantity);
      if (!Number.isInteger(quantity) || quantity <= 0) {
        throw new Error(
          `Order ${o.id} item[${itemIdx}] quantity must be a positive integer.`
        );
      }
      return {
        order_id: o.id,
        product_id: item.productId,
        sku: item.sku,
        name: item.name,
        length: item.length || 'Standard',
        treatment: item.treatment || 'Natural',
        quantity,
        unit_price: Number(item.unitPrice),
        line_total: Number(item.lineTotal),
        unit: item.unit || 'pole',
      };
    });
    orderItemsByOrderId.set(o.id, mappedItems);
  }

  const intakeRows = data.growerIntakes.map((g, idx) => {
    if (!g.id) {
      throw new Error(`Invalid growerIntake at index ${idx}: missing id.`);
    }
    if (!productIds.has(g.productId)) {
      throw new Error(
        `Grower intake ${g.id} references unknown productId "${g.productId}".`
      );
    }
    if (!g.date || !isValidIsoDateString(String(g.date).trim())) {
      throw new Error(`Grower intake ${g.id} has invalid date "${g.date}".`);
    }
    const quantity = Number(g.quantity);
    if (!Number.isInteger(quantity) || quantity <= 0) {
      throw new Error(`Grower intake ${g.id} quantity must be a positive integer.`);
    }
    return {
      id: g.id,
      intake_date: String(g.date).trim(),
      grower_name: g.growerName,
      region: g.region || 'Regional Farm',
      product_id: g.productId,
      product_name: g.productName,
      quantity,
      cost_per_unit: Number(g.costPerUnit),
      grade: g.grade,
    };
  });

  return { productRows, orderRows, orderItemsByOrderId, intakeRows };
}

async function run() {
  const storeData = loadJsonStore();
  const { productRows, orderRows, orderItemsByOrderId, intakeRows } =
    validateAndTransform(storeData);

  const totalOrderItems = Array.from(orderItemsByOrderId.values()).reduce(
    (sum, list) => sum + list.length,
    0
  );

  console.log('Bambooship Store Snapshot Summary:');
  console.log(`- Mode:           ${FORCE_OVERWRITE ? 'FORCE OVERWRITE' : 'NON-DESTRUCTIVE (insert-only on conflict)'}`);
  console.log(`- Products:       ${productRows.length}`);
  console.log(`- Orders:         ${orderRows.length} (${totalOrderItems} order items)`);
  console.log(`- Grower Intakes: ${intakeRows.length}`);

  if (DRY_RUN) {
    console.log('\n[DRY RUN] Validation succeeded. No database calls were made.');
    return;
  }

  const status = getSupabaseServerConfigStatus();
  if (!status.configured) {
    throw new Error(
      `Supabase server config incomplete (hasUrl=${status.hasUrl}, hasServiceKey=${status.hasServiceKey}). Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY before running without --dry-run.`
    );
  }

  const supabase = getSupabaseAdmin();
  const upsertOpts = FORCE_OVERWRITE
    ? { onConflict: 'id' }
    : { onConflict: 'id', ignoreDuplicates: true };

  // 1. Migrate products first (FK parent for order_items and grower_intakes)
  const { error: prodErr } = await supabase
    .from('products')
    .upsert(productRows, upsertOpts);
  if (prodErr) {
    throw new Error(`Failed migrating products: ${prodErr.message}`);
  }
  console.log(`Processed ${productRows.length} products.`);

  // 2. Migrate orders (preserves live status/owner_notes/tracking_ref unless --force-overwrite)
  const { error: ordErr } = await supabase
    .from('orders')
    .upsert(orderRows, upsertOpts);
  if (ordErr) {
    throw new Error(`Failed migrating orders: ${ordErr.message}`);
  }
  console.log(`Processed ${orderRows.length} orders.`);

  // 3. Migrate order_items (insert only when absent, unless --force-overwrite)
  let insertedItemCount = 0;
  let skippedOrdersCount = 0;
  for (const [orderId, items] of orderItemsByOrderId.entries()) {
    if (FORCE_OVERWRITE) {
      const { error: delErr } = await supabase
        .from('order_items')
        .delete()
        .eq('order_id', orderId);
      if (delErr) {
        throw new Error(`Failed clearing existing items for order ${orderId}: ${delErr.message}`);
      }
    } else {
      const { count, error: cntErr } = await supabase
        .from('order_items')
        .select('id', { count: 'exact', head: true })
        .eq('order_id', orderId);
      if (cntErr) {
        throw new Error(`Failed checking existing items for order ${orderId}: ${cntErr.message}`);
      }
      if ((count || 0) > 0) {
        skippedOrdersCount += 1;
        continue;
      }
    }

    if (items.length > 0) {
      const { error: insErr } = await supabase
        .from('order_items')
        .insert(items);
      if (insErr) {
        throw new Error(`Failed inserting items for order ${orderId}: ${insErr.message}`);
      }
      insertedItemCount += items.length;
    }
  }
  console.log(
    `Inserted ${insertedItemCount} order items${skippedOrdersCount ? ` (skipped ${skippedOrdersCount} orders with existing items)` : ''}.`
  );

  // 4. Migrate grower intakes
  const { error: intErr } = await supabase
    .from('grower_intakes')
    .upsert(intakeRows, upsertOpts);
  if (intErr) {
    throw new Error(`Failed migrating grower intakes: ${intErr.message}`);
  }
  console.log(`Processed ${intakeRows.length} grower intakes.`);

  // 5. Resynchronize ID sequences from actual rows in Supabase
  const { data: seqData, error: seqErr } = await supabase.rpc('rpc_sync_id_sequences');
  if (seqErr) {
    throw new Error(`Failed syncing ID sequences: ${seqErr.message}`);
  }
  console.log('Synchronized ID sequences:', JSON.stringify(seqData));
  console.log('Migration complete.');
}

run().catch((err) => {
  console.error('Migration error:', err.message);
  process.exit(1);
});
