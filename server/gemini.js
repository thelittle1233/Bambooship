import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import { resolveTierPrice } from './store.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.join(__dirname, '..');

export const GEMINI_MODEL = 'gemini-4-hydrogen';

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

export function getGeminiApiKey() {
  if (process.env.GEMINI_API_KEY) return process.env.GEMINI_API_KEY.trim();
  const fromLocal = readEnvFileKey(path.join(ROOT_DIR, '.env.local'), 'GEMINI_API_KEY');
  if (fromLocal) return fromLocal;
  const fromEnv = readEnvFileKey(path.join(ROOT_DIR, '.env'), 'GEMINI_API_KEY');
  return fromEnv || '';
}

export function isGeminiConfigured() {
  return Boolean(getGeminiApiKey());
}

const SPEC_RESPONSE_SCHEMA = {
  type: 'object',
  properties: {
    projectTitle: {
      type: 'string',
      description: 'Short architectural or engineering title for this bamboo bill of materials.',
    },
    engineeringSummary: {
      type: 'string',
      description: 'Concise 2-3 sentence structural, curing, and procurement overview tailored to the buyer brief.',
    },
    climateAndTreatmentGuidance: {
      type: 'string',
      description: 'Specific advice on moisture content, preservative treatment, and exposure handling.',
    },
    recommendedLots: {
      type: 'array',
      description: '1 to 5 recommended bamboo lots strictly selected from the live KULM catalog.',
      items: {
        type: 'object',
        properties: {
          productId: {
            type: 'string',
            description: 'Exact product id from the KULM catalog.',
          },
          length: {
            type: 'string',
            description: 'One of the exact length options available on that product.',
          },
          treatment: {
            type: 'string',
            description: 'One of the exact treatment options available on that product.',
          },
          quantity: {
            type: 'integer',
            description: 'Recommended wholesale quantity (>= product moq and <= product stock).',
          },
          roleInProject: {
            type: 'string',
            description: 'Functional role in the build (e.g., Primary Roof Trusses, Acoustic Slats).',
          },
          rationale: {
            type: 'string',
            description: 'Concise engineering reason this species, diameter, treatment, and quantity fit the brief.',
          },
        },
        required: ['productId', 'length', 'treatment', 'quantity', 'roleInProject', 'rationale'],
      },
    },
    procurementNotes: {
      type: 'array',
      items: { type: 'string' },
      description: '2 to 4 practical logistics, joinery, or yard allocation tips for the buyer.',
    },
  },
  required: [
    'projectTitle',
    'engineeringSummary',
    'climateAndTreatmentGuidance',
    'recommendedLots',
    'procurementNotes',
  ],
};

function buildCatalogContext(products) {
  return products
    .filter((p) => p.active !== false && p.stock >= p.moq)
    .map((p) => ({
      productId: p.id,
      sku: p.sku,
      name: p.name,
      botanicalName: p.botanicalName,
      category: p.category,
      diameterRange: p.diameterRange,
      wallThickness: p.wallThickness,
      moistureContent: p.moistureContent,
      lengths: p.lengths,
      treatments: p.treatments,
      unit: p.unit,
      moq: p.moq,
      stock: p.stock,
      grade: p.grade,
      tiers: p.tiers,
      description: p.description,
    }));
}

function normalizeRecommendations(rawLots, products) {
  const activeProducts = products.filter((p) => p.active !== false && p.stock >= p.moq);
  const byId = new Map(activeProducts.map((p) => [p.id, p]));
  const seenKeys = new Set();
  const normalized = [];

  for (const item of Array.isArray(rawLots) ? rawLots : []) {
    const product = byId.get(item?.productId);
    if (!product) continue;

    const length = product.lengths.includes(item.length) ? item.length : product.lengths[0];
    const treatment = product.treatments.includes(item.treatment)
      ? item.treatment
      : product.treatments[0];

    const dedupeKey = `${product.id}-${length}-${treatment}`;
    if (seenKeys.has(dedupeKey)) continue;
    seenKeys.add(dedupeKey);

    const parsedQty = Math.round(Number(item.quantity) || product.moq);
    const quantity = Math.max(product.moq, Math.min(product.stock, parsedQty));
    const unitPrice = resolveTierPrice(product, quantity);
    const basePrice = product.tiers[0]?.price || unitPrice;
    const lineTotal = Number((unitPrice * quantity).toFixed(2));
    const savingsPct =
      basePrice > unitPrice ? Math.round(((basePrice - unitPrice) / basePrice) * 100) : 0;

    normalized.push({
      productId: product.id,
      sku: product.sku,
      name: product.name,
      botanicalName: product.botanicalName,
      category: product.category,
      colorway: product.colorway,
      unit: product.unit,
      moq: product.moq,
      stock: product.stock,
      tiers: product.tiers,
      diameterRange: product.diameterRange,
      wallThickness: product.wallThickness,
      moistureContent: product.moistureContent,
      grade: product.grade,
      image: product.image,
      length,
      treatment,
      quantity,
      unitPrice,
      lineTotal,
      savingsPct,
      roleInProject: String(item.roleInProject || product.category).trim(),
      rationale: String(item.rationale || product.description).trim(),
    });
  }

  return normalized;
}

export async function specifyBambooProject({
  brief,
  climate = '',
  projectScale = '',
  previousInteractionId = '',
  products = [],
}) {
  const apiKey = getGeminiApiKey();
  if (!apiKey) {
    const err = new Error(
      'GEMINI_API_KEY is not configured. Add GEMINI_API_KEY to .env.local or your environment to enable AI Project Specifier.'
    );
    err.statusCode = 503;
    throw err;
  }

  const catalog = buildCatalogContext(products);
  if (catalog.length === 0) {
    const err = new Error('No in-stock bamboo lots are currently available to specify.');
    err.statusCode = 400;
    throw err;
  }

  const ai = new GoogleGenAI({ apiKey });

  const systemInstruction = [
    'You are the senior bamboo structural & architectural procurement engineer for KULM Wholesale Bamboo Supply.',
    'Given a buyer project brief, climate/exposure context, and target scale, produce a practical, accurate Bill of Materials strictly using the live KULM catalog provided.',
    'Rules:',
    '1. Every recommended lot MUST use an exact productId, length, and treatment from the provided catalog JSON.',
    '2. Every quantity MUST be an integer >= product.moq and <= product.stock.',
    '3. Prefer structural/thick-walled species (Guadua, Giant Asper, Moso) for load-bearing frames; Borate/Borax-Boric or Smoke-Cured treatments for humid/outdoor/coastal exposure; interior/slat/woven panel SKUs for partitions and ceilings; Tonkin for scaffolding/agro.',
    '4. Include 1 to 5 distinct lots tailored to the brief—do not pad with irrelevant species.',
    '5. Be concise, technical, and realistic about wholesale bamboo procurement.',
  ].join('\n');

  const promptPayload = [
    `Project Brief: ${brief.trim()}`,
    climate ? `Climate / Exposure: ${climate}` : null,
    projectScale ? `Target Scale / Budget Tier: ${projectScale}` : null,
    `Live KULM Yard Catalog (JSON):\n${JSON.stringify(catalog)}`,
  ]
    .filter(Boolean)
    .join('\n\n');

  const requestParams = {
    model: GEMINI_MODEL,
    system_instruction: systemInstruction,
    input: promptPayload,
    response_format: {
      type: 'text',
      mime_type: 'application/json',
      schema: SPEC_RESPONSE_SCHEMA,
    },
  };

  if (previousInteractionId) {
    requestParams.previous_interaction_id = previousInteractionId;
  }

  const interaction = await ai.interactions.create(requestParams);

  let parsed;
  try {
    parsed = JSON.parse(interaction.output_text || '{}');
  } catch {
    const err = new Error('Gemini returned an unreadable specification payload. Please try again.');
    err.statusCode = 502;
    throw err;
  }

  const recommendedLots = normalizeRecommendations(parsed.recommendedLots, products);
  const subtotal = Number(
    recommendedLots.reduce((sum, lot) => sum + lot.lineTotal, 0).toFixed(2)
  );
  const logisticsEstimate = recommendedLots.length
    ? Number(Math.max(95, Math.min(850, subtotal * 0.065)).toFixed(2))
    : 0;
  const estimatedTotal = Number((subtotal + logisticsEstimate).toFixed(2));

  return {
    interactionId: interaction.id,
    model: GEMINI_MODEL,
    projectTitle: String(parsed.projectTitle || 'Custom Bamboo Specification').trim(),
    engineeringSummary: String(parsed.engineeringSummary || '').trim(),
    climateAndTreatmentGuidance: String(parsed.climateAndTreatmentGuidance || '').trim(),
    recommendedLots,
    procurementNotes: Array.isArray(parsed.procurementNotes)
      ? parsed.procurementNotes.map((n) => String(n).trim()).filter(Boolean)
      : [],
    pricing: {
      subtotal,
      logisticsEstimate,
      estimatedTotal,
    },
    usage: interaction.usage || null,
  };
}
