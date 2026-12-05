import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.join(__dirname, 'data');
const STORE_PATH = path.join(DATA_DIR, 'store.json');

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
  return PRODUCT_IMAGE_MAP[product?.id] || CATEGORY_IMAGE_MAP[product?.category] || '/images/cat-structural-moso.jpg';
}

const INITIAL_DATA = {
  products: [
    {
      id: 'moso-structural',
      sku: 'KLM-MOS-01',
      name: 'Moso Structural Culms',
      botanicalName: 'Phyllostachys edulis',
      category: 'Structural & Framing',
      origin: 'Anji Highland Cooperatives',
      diameterRange: '80 – 110 mm',
      wallThickness: '10 – 14 mm',
      moistureContent: '11% – 13% Kiln',
      lengths: ['3.0m', '6.0m', '8.0m'],
      treatments: ['Borate Pressure-Treated', 'Kiln-Dried Natural', 'Raw Seasoned'],
      unit: 'pole',
      moq: 25,
      stock: 1450,
      grade: 'Grade-A Structural',
      colorway: 'golden-honey',
      image: '/images/cat-structural-moso.jpg',
      description:
        'Thick-walled commercial timber bamboo harvested at 5-year maturity. Straight grain with high compressive load capacity for roof trusses, pavilions, and architectural framing.',
      tiers: [
        { min: 25, label: 'Lot (25+)', price: 18.5 },
        { min: 100, label: 'Pallet (100+)', price: 15.8 },
        { min: 500, label: 'Container (500+)', price: 13.4 },
      ],
      active: true,
    },
    {
      id: 'guadua-heavy',
      sku: 'KLM-GUA-02',
      name: 'Guadua Heavy Timber Poles',
      botanicalName: 'Guadua angustifolia',
      category: 'Structural & Framing',
      origin: 'Cauca River Valley Guild',
      diameterRange: '100 – 140 mm',
      wallThickness: '14 – 20 mm',
      moistureContent: '12% – 14% Cured',
      lengths: ['4.0m', '6.0m', '9.0m'],
      treatments: ['Borax-Boric Dip', 'Smoke-Cured', 'Kiln-Dried'],
      unit: 'pole',
      moq: 20,
      stock: 880,
      grade: 'Heavy Load-Bearing',
      colorway: 'olive-amber',
      image: '/images/cat-structural-guadua.jpg',
      description:
        'Known globally as vegetable steel. Exceptional tensile-to-weight ratio with dense nodal diaphragms, graded specifically for bridge decking, resorts, and multi-story frames.',
      tiers: [
        { min: 20, label: 'Lot (20+)', price: 26.0 },
        { min: 100, label: 'Pallet (100+)', price: 22.5 },
        { min: 400, label: 'Bulk (400+)', price: 19.2 },
      ],
      active: true,
    },
    {
      id: 'asper-giant',
      sku: 'KLM-ASP-03',
      name: 'Giant Asper Pavilion Poles',
      botanicalName: 'Dendrocalamus asper',
      category: 'Structural & Framing',
      origin: 'Upland Grower Collective',
      diameterRange: '120 – 160 mm',
      wallThickness: '16 – 22 mm',
      moistureContent: '13% Seasoned',
      lengths: ['6.0m', '8.0m', '10.0m'],
      treatments: ['Borate Pressure-Treated', 'Kiln-Dried'],
      unit: 'pole',
      moq: 15,
      stock: 620,
      grade: 'Pavilion Span',
      colorway: 'deep-moss',
      image: '/images/cat-structural-asper.jpg',
      description:
        'Large-caliber primary structural columns sourced from mature clumping groves. Uniform taper across 8–10m spans for hospitality structures and civic canopies.',
      tiers: [
        { min: 15, label: 'Lot (15+)', price: 32.0 },
        { min: 75, label: 'Pallet (75+)', price: 28.0 },
        { min: 250, label: 'Bulk (250+)', price: 24.5 },
      ],
      active: true,
    },
    {
      id: 'kuro-black',
      sku: 'KLM-KUR-04',
      name: 'Kuro Black Specimen Culms',
      botanicalName: 'Phyllostachys nigra',
      category: 'Interior & Architectural',
      origin: 'Smallholder Heritage Farms',
      diameterRange: '35 – 55 mm',
      wallThickness: '5 – 7 mm',
      moistureContent: '10% Studio-Dry',
      lengths: ['2.4m', '3.6m', '4.8m'],
      treatments: ['UV Matte Seal', 'Heat-Cured Natural'],
      unit: 'pole',
      moq: 30,
      stock: 1120,
      grade: 'Select Architectural',
      colorway: 'obsidian-char',
      image: '/images/cat-interior-black.jpg',
      description:
        'Naturally obsidian-patinated culms cured in shaded drying racks to preserve deep espresso-charcoal luster. Prized for acoustic baffles, interior partitions, and hotel screens.',
      tiers: [
        { min: 30, label: 'Lot (30+)', price: 14.0 },
        { min: 150, label: 'Pallet (150+)', price: 11.8 },
        { min: 500, label: 'Bulk (500+)', price: 9.9 },
      ],
      active: true,
    },
    {
      id: 'tonkin-cane',
      sku: 'KLM-TON-05',
      name: 'Tonkin High-Tensile Cane',
      botanicalName: 'Pseudosasa amabilis',
      category: 'Scaffolding & Agro',
      origin: 'Pearl Basin Smallholders',
      diameterRange: '28 – 42 mm',
      wallThickness: '5 – 8 mm',
      moistureContent: '14% Air-Seasoned',
      lengths: ['3.0m', '4.5m', '6.0m'],
      treatments: ['Air-Seasoned', 'Borate Dip'],
      unit: 'pole',
      moq: 50,
      stock: 3800,
      grade: 'Scaffolding & Agro',
      colorway: 'straw-cane',
      image: '/images/cat-scaffolding-tonkin.jpg',
      description:
        'Exceptionally straight, high-fiber cane with low node protrusion. Supplied in high-volume uniform bundles to agricultural agencies, nurseries, and scaffolding contractors.',
      tiers: [
        { min: 50, label: 'Bundle (50+)', price: 6.8 },
        { min: 250, label: 'Crate (250+)', price: 5.6 },
        { min: 1000, label: 'Fleet (1000+)', price: 4.5 },
      ],
      active: true,
    },
    {
      id: 'woven-panels',
      sku: 'KLM-PNL-06',
      name: 'Carbonized Woven Acoustic Panels',
      botanicalName: 'Moso Strand & Veneer',
      category: 'Panels & Slats',
      origin: 'Regional Mill Cooperative',
      diameterRange: '1220 × 2440 mm',
      wallThickness: '8 mm / 12 mm',
      moistureContent: '9% Precision-Pressed',
      lengths: ['2.44m Sheet'],
      treatments: ['Carbonized Matte', 'Class-B Fire Retardant'],
      unit: 'sheet',
      moq: 10,
      stock: 440,
      grade: 'Acoustic Interior',
      colorway: 'roasted-caramel',
      image: '/images/cat-panels-woven.jpg',
      description:
        'Cross-laminated woven bamboo veneer sheets milled to architectural tolerance. Ready for CNC joinery, ceiling coffers, commercial wall linings, and cabinetry.',
      tiers: [
        { min: 10, label: 'Pack (10+)', price: 64.0 },
        { min: 50, label: 'Crate (50+)', price: 55.0 },
        { min: 200, label: 'Container (200+)', price: 48.0 },
      ],
      active: true,
    },
    {
      id: 'tulda-slats',
      sku: 'KLM-TUL-07',
      name: 'Precision Split Louver Slats',
      botanicalName: 'Bambusa tulda',
      category: 'Panels & Slats',
      origin: 'Delta & Assam Growers',
      diameterRange: '38 – 45 mm width',
      wallThickness: '7 mm milled',
      moistureContent: '11% Kiln-Dried',
      lengths: ['2.0m', '3.0m'],
      treatments: ['Kiln-Dried', 'Exterior Oil Seal'],
      unit: 'bundle (10 slats)',
      moq: 20,
      stock: 2600,
      grade: 'Exterior Cladding',
      colorway: 'warm-ochre',
      image: '/images/cat-panels-slats.jpg',
      description:
        'Precision-planed exterior bamboo slats packaged in matched 10-piece bundles. Engineered for facade sun-shading louvers, privacy fencing, and pergola roofs.',
      tiers: [
        { min: 20, label: 'Lot (20+)', price: 21.0 },
        { min: 100, label: 'Pallet (100+)', price: 18.2 },
        { min: 400, label: 'Bulk (400+)', price: 15.5 },
      ],
      active: true,
    },
    {
      id: 'vulgaris-craft',
      sku: 'KLM-VUL-08',
      name: 'Joinery & Furniture Cane',
      botanicalName: 'Bambusa vulgaris',
      category: 'Craft & Furniture',
      origin: 'Village Craft Co-ops',
      diameterRange: '45 – 70 mm',
      wallThickness: '7 – 10 mm',
      moistureContent: '12% Seasoned',
      lengths: ['2.5m', '4.0m'],
      treatments: ['Bleached Natural', 'Smoke-Toned', 'Raw Green'],
      unit: 'pole',
      moq: 30,
      stock: 1950,
      grade: 'Joinery & Bendable',
      colorway: 'sand-bamboo',
      image: '/images/cat-craft-vulgaris.jpg',
      description:
        'Flexible, clean-skin culms selected for steam-bending, hospitality furniture fabrication, lighting fixtures, and custom artisan fabrication workshops.',
      tiers: [
        { min: 30, label: 'Lot (30+)', price: 9.5 },
        { min: 150, label: 'Pallet (150+)', price: 8.1 },
        { min: 600, label: 'Bulk (600+)', price: 6.9 },
      ],
      active: true,
    },
  ],
  orders: [
    {
      id: 'KLM-2601',
      createdAt: '2026-12-05T09:15:00.000Z',
      status: 'PENDING_APPROVAL',
      buyer: {
        companyName: 'Vana Civic Architecture LLP',
        contactName: 'Arjun Deshmukh',
        buyerType: 'Architecture & Design Agency',
        email: 'procurement@vanacivic.com',
        phone: '+91 98204 11490',
        deliveryAddress: 'Plot 14, Industrial Timber Corridor, Pune 411019',
        requestedDate: '2026-12-18',
        notes: 'Need uniform straightness tolerance for exposed pavilion ceiling spans.',
      },
      items: [
        {
          productId: 'moso-structural',
          sku: 'KLM-MOS-01',
          name: 'Moso Structural Culms',
          length: '6.0m',
          treatment: 'Borate Pressure-Treated',
          quantity: 120,
          unitPrice: 15.8,
          lineTotal: 1896.0,
          unit: 'pole',
        },
        {
          productId: 'kuro-black',
          sku: 'KLM-KUR-04',
          name: 'Kuro Black Specimen Culms',
          length: '3.6m',
          treatment: 'UV Matte Seal',
          quantity: 60,
          unitPrice: 14.0,
          lineTotal: 840.0,
          unit: 'pole',
        },
      ],
      subtotal: 2736.0,
      logisticsEstimate: 185.0,
      totalAmount: 2921.0,
      ownerNotes: '',
      reviewedAt: null,
      trackingRef: null,
    },
    {
      id: 'KLM-2602',
      createdAt: '2026-12-05T14:40:00.000Z',
      status: 'PENDING_APPROVAL',
      buyer: {
        companyName: 'Terrace Resort Developments',
        contactName: 'Elena Rostova',
        buyerType: 'Hospitality Contractor',
        email: 'supply@terraceresorts.co',
        phone: '+1 415 889 2310',
        deliveryAddress: 'Coastal Eco-Park Phase II, Dock B',
        requestedDate: '2026-12-22',
        notes: 'Requesting phytosanitary certificate with dispatch manifest.',
      },
      items: [
        {
          productId: 'guadua-heavy',
          sku: 'KLM-GUA-02',
          name: 'Guadua Heavy Timber Poles',
          length: '9.0m',
          treatment: 'Borax-Boric Dip',
          quantity: 100,
          unitPrice: 22.5,
          lineTotal: 2250.0,
          unit: 'pole',
        },
        {
          productId: 'woven-panels',
          sku: 'KLM-PNL-06',
          name: 'Carbonized Woven Acoustic Panels',
          length: '2.44m Sheet',
          treatment: 'Class-B Fire Retardant',
          quantity: 50,
          unitPrice: 55.0,
          lineTotal: 2750.0,
          unit: 'sheet',
        },
      ],
      subtotal: 5000.0,
      logisticsEstimate: 310.0,
      totalAmount: 5310.0,
      ownerNotes: '',
      reviewedAt: null,
      trackingRef: null,
    },
    {
      id: 'KLM-2598',
      createdAt: '2026-12-03T11:20:00.000Z',
      status: 'APPROVED',
      buyer: {
        companyName: 'Greenfield Agro Infrastructure',
        contactName: 'Marcus Vance',
        buyerType: 'Agricultural Agency',
        email: 'orders@greenfieldagro.org',
        phone: '+1 503 442 9912',
        deliveryAddress: 'Warehouse 7, Valley Distribution Hub',
        requestedDate: '2026-12-12',
        notes: 'Flatbed side-unload preferred.',
      },
      items: [
        {
          productId: 'tonkin-cane',
          sku: 'KLM-TON-05',
          name: 'Tonkin High-Tensile Cane',
          length: '4.5m',
          treatment: 'Air-Seasoned',
          quantity: 300,
          unitPrice: 5.6,
          lineTotal: 1680.0,
          unit: 'pole',
        },
      ],
      subtotal: 1680.0,
      logisticsEstimate: 140.0,
      totalAmount: 1820.0,
      ownerNotes: 'Allocated from Pearl Basin Lot #PB-19. Loading scheduled Dec 10.',
      reviewedAt: '2026-12-03T16:05:00.000Z',
      trackingRef: 'TRK-KLM-8841',
    },
  ],
  growerIntakes: [
    {
      id: 'INT-904',
      date: '2026-12-04',
      growerName: 'Ramesh Nair & Sons Co-op',
      region: 'Wayanad Foothills',
      productId: 'moso-structural',
      productName: 'Moso Structural Culms',
      quantity: 420,
      costPerUnit: 8.2,
      grade: 'Grade-A Structural',
    },
    {
      id: 'INT-903',
      date: '2026-12-02',
      growerName: 'Cauca River Growers Guild',
      region: 'Quindio Belt',
      productId: 'guadua-heavy',
      productName: 'Guadua Heavy Timber Poles',
      quantity: 280,
      costPerUnit: 12.4,
      grade: 'Heavy Load-Bearing',
    },
    {
      id: 'INT-902',
      date: '2026-11-29',
      growerName: 'Chen Valley Smallholders',
      region: 'Pearl Basin',
      productId: 'tonkin-cane',
      productName: 'Tonkin High-Tensile Cane',
      quantity: 1200,
      costPerUnit: 2.35,
      grade: 'Scaffolding & Agro',
    },
    {
      id: 'INT-901',
      date: '2026-11-25',
      growerName: 'Lakshmi Bamboo Artisans',
      region: 'Upper Assam',
      productId: 'tulda-slats',
      productName: 'Precision Split Louver Slats',
      quantity: 650,
      costPerUnit: 9.8,
      grade: 'Exterior Cladding',
    },
  ],
};

function ensureStore() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(STORE_PATH)) {
    fs.writeFileSync(STORE_PATH, JSON.stringify(INITIAL_DATA, null, 2), 'utf8');
  }
}

export function readStore() {
  ensureStore();
  const raw = fs.readFileSync(STORE_PATH, 'utf8').replace(/^\uFEFF/, '');
  const parsed = JSON.parse(raw);
  if (Array.isArray(parsed.products)) {
    parsed.products = parsed.products.map((p) => ({
      ...p,
      image: resolveProductImage(p),
    }));
  }
  return parsed;
}

export function writeStore(data) {
  ensureStore();
  const tempPath = `${STORE_PATH}.tmp`;
  fs.writeFileSync(tempPath, JSON.stringify(data, null, 2), 'utf8');
  fs.renameSync(tempPath, STORE_PATH);
}

export function resolveTierPrice(product, quantity) {
  if (!product?.tiers?.length) return 0;
  const sorted = [...product.tiers].sort((a, b) => b.min - a.min);
  const match = sorted.find((t) => quantity >= t.min);
  return match ? match.price : product.tiers[0].price;
}
