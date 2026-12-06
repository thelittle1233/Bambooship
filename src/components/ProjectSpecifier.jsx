import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Sparkles,
  Compass,
  ShieldCheck,
  ShoppingBag,
  Plus,
  Check,
  AlertCircle,
  RefreshCw,
  Layers,
  ThermometerSun,
  ArrowRight,
  Send,
} from 'lucide-react';
import { api, formatCurrency } from '../api';
import BambooSpecimen from './BambooSpecimen';

const PRESET_BRIEFS = [
  {
    label: 'Coastal Resort Pavilion',
    climate: 'Tropical / Coastal',
    scale: 'Commercial Build',
    brief:
      '14m x 9m open-air oceanfront dining pavilion in a humid coastal climate. Needs primary load-bearing roof trusses, secondary rafters, and woven ceiling panels resistant to salt air and borers.',
  },
  {
    label: 'Acoustic Café Interior',
    climate: 'Dry Interior',
    scale: 'Boutique Lot',
    brief:
      '220 sqm urban specialty café fit-out requiring dramatic dark architectural feature columns, warm acoustic ceiling slats, and woven partition screens.',
  },
  {
    label: 'Site Scaffolding & Bracing',
    climate: 'Temperate Outdoor',
    scale: 'Resort / Container',
    brief:
      'Multi-story commercial facade restoration requiring high-tensile straight scaffolding cane and structural tie poles for rapid exterior rigging.',
  },
  {
    label: 'Boutique Furniture Run',
    climate: 'Dry Interior',
    scale: 'Boutique Lot',
    brief:
      'Custom hospitality furniture batch of 40 lounge frames, bar front cladding, and decorative joinery screens.',
  },
];

const CLIMATE_OPTIONS = [
  'Tropical / Coastal',
  'Temperate Outdoor',
  'Dry Interior',
  'High-Load Structural',
];

const SCALE_OPTIONS = ['Boutique Lot', 'Commercial Build', 'Resort / Container'];

function toCartItem(lot) {
  return {
    productId: lot.productId,
    sku: lot.sku,
    name: lot.name,
    botanicalName: lot.botanicalName,
    colorway: lot.colorway,
    unit: lot.unit,
    moq: lot.moq,
    stock: lot.stock,
    tiers: lot.tiers,
    length: lot.length,
    treatment: lot.treatment,
    quantity: lot.quantity,
  };
}

export default function ProjectSpecifier({ onAddLotToCart, onAddAllToCart, onBrowseCatalog }) {
  const [aiStatus, setAiStatus] = useState({ checked: false, configured: true, model: 'gemini-4-hydrogen' });
  const [brief, setBrief] = useState('');
  const [climate, setClimate] = useState('Tropical / Coastal');
  const [projectScale, setProjectScale] = useState('Commercial Build');
  const [followUp, setFollowUp] = useState('');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [spec, setSpec] = useState(null);
  const [addedLotKeys, setAddedLotKeys] = useState({});

  useEffect(() => {
    let active = true;
    api
      .getAiStatus()
      .then((res) => {
        if (active) setAiStatus({ checked: true, ...res });
      })
      .catch(() => {
        if (active) setAiStatus({ checked: true, configured: false, model: 'gemini-4-hydrogen' });
      });
    return () => {
      active = false;
    };
  }, []);

  async function runSpecifier({ promptText, previousInteractionId = '' }) {
    setError('');
    setLoading(true);
    try {
      const result = await api.specifyProject({
        brief: promptText,
        climate,
        projectScale,
        previousInteractionId,
      });
      setSpec(result);
      setAddedLotKeys({});
      setFollowUp('');
    } catch (err) {
      setError(err.message || 'Unable to generate bamboo specification.');
    } finally {
      setLoading(false);
    }
  }

  function handleSubmitBrief(e) {
    e.preventDefault();
    if (!brief.trim()) return;
    runSpecifier({ promptText: brief.trim() });
  }

  function handleSubmitRefinement(e) {
    e.preventDefault();
    if (!followUp.trim() || !spec?.interactionId) return;
    runSpecifier({
      promptText: followUp.trim(),
      previousInteractionId: spec.interactionId,
    });
  }

  function handleApplyPreset(preset) {
    setBrief(preset.brief);
    setClimate(preset.climate);
    setProjectScale(preset.scale);
    setError('');
  }

  function handleAddSingleLot(lot) {
    const key = `${lot.productId}-${lot.length}-${lot.treatment}`;
    onAddLotToCart(toCartItem(lot), false);
    setAddedLotKeys((prev) => ({ ...prev, [key]: true }));
    setTimeout(() => {
      setAddedLotKeys((prev) => ({ ...prev, [key]: false }));
    }, 1800);
  }

  function handleAddEntireSpec() {
    if (!spec?.recommendedLots?.length) return;
    onAddAllToCart(spec.recommendedLots.map(toCartItem));
  }

  return (
    <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
      {/* Header */}
      <div className="flex flex-col justify-between gap-5 border-b border-ink/10 pb-7 lg:flex-row lg:items-end">
        <div>
          <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-[#3E5641]/25 bg-[#3E5641]/10 px-3 py-1">
            <Sparkles className="h-3.5 w-3.5 text-[#3E5641]" />
            <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#3E5641]">
              Gemini API · {aiStatus.model}
            </span>
          </div>
          <h1 className="font-serif text-3xl tracking-tight text-ink sm:text-5xl">
            AI Project Specifier &{' '}
            <span className="italic text-[#3E5641]">Bill of Materials</span>
          </h1>
          <p className="mt-2.5 max-w-2xl text-sm leading-relaxed text-ink/70 sm:text-base">
            Describe your structure, span, or interior fit-out. Gemini evaluates KULM’s live yard inventory, curing treatments, MOQs, and volume tiers to assemble a ready-to-order specification.
          </p>
        </div>

        <button
          onClick={onBrowseCatalog}
          className="inline-flex items-center gap-2 self-start rounded-full border border-ink/15 bg-white/80 px-4 py-2 text-xs font-medium text-ink transition-colors hover:border-ink/35 hover:bg-[#ECE8DD]"
        >
          <span>Browse Raw Catalog</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* API Key Setup Notice if not yet configured */}
      {aiStatus.checked && !aiStatus.configured && (
        <div className="mt-6 flex flex-col gap-2 rounded-2xl border border-[#A67C52]/35 bg-[#A67C52]/10 p-4 text-xs text-ink sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-2.5">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#8C662A]" />
            <div>
              <p className="font-semibold text-[#6F4F1D]">
                Gemini API Key Required for Live Specification
              </p>
              <p className="mt-0.5 text-ink/75">
                Add <code className="rounded bg-white/70 px-1.5 py-0.5 font-mono text-[11px]">GEMINI_API_KEY=your_key</code> to{' '}
                <code className="rounded bg-white/70 px-1.5 py-0.5 font-mono text-[11px]">.env.local</code> and restart the API server to enable live Gemini 4 Hydrogen recommendations.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Main Split Grid */}
      <div className="mt-8 grid gap-8 lg:grid-cols-12">
        {/* Left Input Form */}
        <div className="lg:col-span-5">
          <form
            onSubmit={handleSubmitBrief}
            className="rounded-3xl border border-ink/12 bg-white/80 p-6 shadow-sm backdrop-blur-sm"
          >
            <div className="flex items-center justify-between">
              <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-ink/55">
                1. Architectural Brief
              </span>
              <span className="font-mono text-[10px] text-ink/45">Live Stock Grounded</span>
            </div>

            {/* Quick Presets */}
            <div className="mt-3">
              <p className="text-[11px] font-medium text-ink/60">Sample project briefs:</p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {PRESET_BRIEFS.map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => handleApplyPreset(preset)}
                    className="rounded-full border border-ink/15 bg-[#F6F4EE] px-3 py-1 text-[11px] font-medium text-ink/80 transition-colors hover:border-[#3E5641] hover:bg-[#3E5641]/10 hover:text-[#3E5641]"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>

            <textarea
              rows={5}
              value={brief}
              onChange={(e) => setBrief(e.target.value)}
              placeholder="e.g., 12m x 8m open-air eco-resort pavilion in a humid coastal region. Need primary structural poles, ceiling louvers, and borate-treated framing..."
              className="mt-4 w-full rounded-2xl border border-ink/15 bg-[#F6F4EE]/70 p-3.5 text-sm leading-relaxed text-ink placeholder:text-ink/40 focus:border-[#3E5641] focus:bg-white focus:outline-none"
            />

            {/* Climate Selector */}
            <div className="mt-5">
              <label className="flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.14em] text-ink/55">
                <ThermometerSun className="h-3.5 w-3.5 text-[#A67C52]" />
                Environment & Exposure
              </label>
              <div className="mt-2 grid grid-cols-2 gap-2">
                {CLIMATE_OPTIONS.map((opt) => {
                  const active = climate === opt;
                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setClimate(opt)}
                      className={`rounded-xl border px-3 py-2 text-left text-xs font-medium transition-all ${
                        active
                          ? 'border-[#181A17] bg-[#181A17] text-[#F6F4EE]'
                          : 'border-ink/12 bg-[#F6F4EE]/60 text-ink/75 hover:border-ink/30'
                      }`}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Project Scale Selector */}
            <div className="mt-5">
              <label className="flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.14em] text-ink/55">
                <Layers className="h-3.5 w-3.5 text-[#3E5641]" />
                Procurement Scale
              </label>
              <div className="mt-2 grid grid-cols-3 gap-2">
                {SCALE_OPTIONS.map((opt) => {
                  const active = projectScale === opt;
                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setProjectScale(opt)}
                      className={`rounded-xl border px-2.5 py-2 text-center text-[11px] font-medium transition-all ${
                        active
                          ? 'border-[#3E5641] bg-[#3E5641] text-[#F6F4EE]'
                          : 'border-ink/12 bg-[#F6F4EE]/60 text-ink/75 hover:border-ink/30'
                      }`}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>
            </div>

            {error && (
              <div className="mt-4 flex items-start gap-2 rounded-xl border border-[#B5533C]/30 bg-[#B5533C]/10 p-3 text-xs text-[#8E3A26]">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={loading || brief.trim().length < 8}
              className="mt-6 flex w-full items-center justify-center gap-2 rounded-full bg-[#1F2A22] px-6 py-3.5 text-sm font-medium text-[#F6F4EE] shadow-sm transition-all hover:bg-[#181A17] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading ? (
                <>
                  <RefreshCw className="h-4 w-4 animate-spin text-[#E6C98B]" />
                  <span>Specifying with Gemini 4 Hydrogen...</span>
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4 text-[#E6C98B]" />
                  <span>Generate Bamboo Bill of Materials</span>
                </>
              )}
            </button>
          </form>
        </div>

        {/* Right Output Column */}
        <div className="lg:col-span-7">
          <AnimatePresence mode="wait">
            {!spec && !loading && (
              <motion.div
                key="spec-empty"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="flex h-full min-h-[420px] flex-col items-center justify-center rounded-3xl border border-dashed border-ink/20 bg-[#ECE8DD]/40 p-8 text-center"
              >
                <div className="flex h-14 w-14 items-center justify-center rounded-full border border-ink/15 bg-[#F6F4EE]">
                  <Compass className="h-6 w-6 text-[#3E5641]" />
                </div>
                <h2 className="mt-4 font-serif text-2xl text-ink">
                  Ready to engineer your bamboo requisition
                </h2>
                <p className="mt-2 max-w-md text-xs leading-relaxed text-ink/65 sm:text-sm">
                  Enter a brief on the left or select a sample project. Gemini maps your requirements against live KULM yard stock, wall thickness specs, preservative treatments, and tier pricing.
                </p>
              </motion.div>
            )}

            {loading && !spec && (
              <motion.div
                key="spec-loading"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="flex h-full min-h-[420px] flex-col items-center justify-center rounded-3xl border border-ink/10 bg-white/60 p-8 text-center"
              >
                <div className="h-10 w-10 animate-spin rounded-full border-2 border-[#3E5641]/25 border-t-[#3E5641]" />
                <p className="mt-4 font-serif text-xl text-ink">
                  Calculating spans, treatments & yard tiers...
                </p>
                <p className="mt-1 font-mono text-[11px] uppercase tracking-widest text-ink/50">
                  Querying {aiStatus.model}
                </p>
              </motion.div>
            )}

            {spec && (
              <motion.div
                key="spec-result"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                className="space-y-5"
              >
                {/* Engineering Summary Card */}
                <div className="rounded-3xl border border-ink/12 bg-white/85 p-6 shadow-sm">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#3E5641]">
                        Verified Yard Specification
                      </span>
                      <h2 className="mt-1 font-serif text-2xl text-ink sm:text-3xl">
                        {spec.projectTitle}
                      </h2>
                    </div>
                    {spec.recommendedLots?.length > 0 && (
                      <button
                        onClick={handleAddEntireSpec}
                        className="inline-flex items-center gap-2 rounded-full bg-[#1F2A22] px-5 py-2.5 text-xs font-medium text-[#F6F4EE] shadow-sm transition-colors hover:bg-[#3E5641]"
                      >
                        <ShoppingBag className="h-3.5 w-3.5 text-[#E6C98B]" />
                        <span>Add Entire Spec ({spec.recommendedLots.length} Lots)</span>
                      </button>
                    )}
                  </div>

                  <p className="mt-3 text-sm leading-relaxed text-ink/80">
                    {spec.engineeringSummary}
                  </p>

                  {spec.climateAndTreatmentGuidance && (
                    <div className="mt-4 rounded-2xl border border-[#3E5641]/20 bg-[#3E5641]/5 p-4">
                      <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.15em] text-[#3E5641]">
                        <ShieldCheck className="h-3.5 w-3.5" />
                        Curing & Exposure Guidance
                      </div>
                      <p className="mt-1.5 text-xs leading-relaxed text-ink/80">
                        {spec.climateAndTreatmentGuidance}
                      </p>
                    </div>
                  )}

                  {/* Pricing Rollup */}
                  <div className="mt-5 grid grid-cols-3 gap-3 rounded-2xl border border-ink/10 bg-[#F6F4EE] p-4">
                    <div>
                      <span className="font-mono text-[10px] uppercase tracking-wider text-ink/50">
                        Materials Subtotal
                      </span>
                      <p className="mt-0.5 font-mono text-base font-semibold text-ink">
                        {formatCurrency(spec.pricing?.subtotal)}
                      </p>
                    </div>
                    <div>
                      <span className="font-mono text-[10px] uppercase tracking-wider text-ink/50">
                        Est. Freight
                      </span>
                      <p className="mt-0.5 font-mono text-base font-semibold text-ink">
                        {formatCurrency(spec.pricing?.logisticsEstimate)}
                      </p>
                    </div>
                    <div>
                      <span className="font-mono text-[10px] uppercase tracking-wider text-ink/50">
                        Estimated Total
                      </span>
                      <p className="mt-0.5 font-mono text-base font-semibold text-[#3E5641]">
                        {formatCurrency(spec.pricing?.estimatedTotal)}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Recommended Lots */}
                <div className="space-y-3">
                  {spec.recommendedLots?.map((lot) => {
                    const key = `${lot.productId}-${lot.length}-${lot.treatment}`;
                    const justAdded = Boolean(addedLotKeys[key]);
                    return (
                      <div
                        key={key}
                        className="rounded-2xl border border-ink/12 bg-white/90 p-4 shadow-sm transition-shadow hover:shadow-md sm:p-5"
                      >
                        <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
                          <div className="h-24 w-full shrink-0 overflow-hidden rounded-xl border border-ink/10 bg-[#ECE8DD] sm:w-32">
                            {lot.image ? (
                              <img
                                src={lot.image}
                                alt={lot.name}
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <BambooSpecimen
                                colorway={lot.colorway}
                                sku={lot.sku}
                                diameter={lot.diameterRange}
                                className="h-full w-full"
                              />
                            )}
                          </div>

                          <div className="flex-1">
                            <div className="flex flex-wrap items-start justify-between gap-2">
                              <div>
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="rounded-full bg-[#ECE8DD] px-2.5 py-0.5 font-mono text-[10px] font-semibold text-ink/80">
                                    {lot.roleInProject}
                                  </span>
                                  <span className="font-mono text-[10px] text-ink/50">
                                    {lot.sku} · {lot.diameterRange}
                                  </span>
                                </div>
                                <h3 className="mt-1 font-serif text-xl text-ink">{lot.name}</h3>
                              </div>

                              <div className="text-right">
                                <p className="font-mono text-base font-semibold text-ink">
                                  {formatCurrency(lot.lineTotal)}
                                </p>
                                <p className="font-mono text-[11px] text-ink/55">
                                  {lot.quantity} {lot.unit}s × {formatCurrency(lot.unitPrice)}
                                  {lot.savingsPct > 0 && (
                                    <span className="ml-1.5 text-[#3E5641]">
                                      (-{lot.savingsPct}% tier)
                                    </span>
                                  )}
                                </p>
                              </div>
                            </div>

                            <p className="mt-2 text-xs leading-relaxed text-ink/75">
                              {lot.rationale}
                            </p>

                            <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-ink/10 pt-3">
                              <div className="flex flex-wrap gap-1.5 font-mono text-[10px] text-ink/70">
                                <span className="rounded-md bg-[#F6F4EE] px-2 py-1">
                                  Length: {lot.length}
                                </span>
                                <span className="rounded-md bg-[#F6F4EE] px-2 py-1">
                                  {lot.treatment}
                                </span>
                                <span className="rounded-md bg-[#F6F4EE] px-2 py-1">
                                  Yard Stock: {lot.stock}
                                </span>
                              </div>

                              <button
                                onClick={() => handleAddSingleLot(lot)}
                                className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-medium transition-all ${
                                  justAdded
                                    ? 'bg-[#3E5641] text-[#F6F4EE]'
                                    : 'border border-ink/20 bg-[#F6F4EE] text-ink hover:border-[#181A17] hover:bg-[#181A17] hover:text-[#F6F4EE]'
                                }`}
                              >
                                {justAdded ? (
                                  <>
                                    <Check className="h-3.5 w-3.5" />
                                    <span>Added to Requisition</span>
                                  </>
                                ) : (
                                  <>
                                    <Plus className="h-3.5 w-3.5" />
                                    <span>Add Lot</span>
                                  </>
                                )}
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Logistics & Procurement Notes */}
                {spec.procurementNotes?.length > 0 && (
                  <div className="rounded-2xl border border-ink/10 bg-[#ECE8DD]/60 p-4">
                    <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-ink/55">
                      Site & Logistics Notes
                    </span>
                    <ul className="mt-2 space-y-1.5 text-xs text-ink/75">
                      {spec.procurementNotes.map((note, idx) => (
                        <li key={idx} className="flex items-start gap-2">
                          <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-[#3E5641]" />
                          <span>{note}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Follow-up Refinement Bar (Stateful Interaction) */}
                <form
                  onSubmit={handleSubmitRefinement}
                  className="flex flex-col gap-2 rounded-2xl border border-ink/15 bg-white/85 p-3 sm:flex-row sm:items-center"
                >
                  <input
                    type="text"
                    value={followUp}
                    onChange={(e) => setFollowUp(e.target.value)}
                    placeholder="Refine this spec (e.g., 'Switch to 8m poles' or 'Double quantities for 2 pavilions')..."
                    className="flex-1 bg-transparent px-2 py-1.5 text-xs text-ink placeholder:text-ink/45 focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={loading || followUp.trim().length < 4}
                    className="inline-flex items-center justify-center gap-1.5 rounded-full bg-[#181A17] px-4 py-2 text-xs font-medium text-[#F6F4EE] transition-colors hover:bg-[#3E5641] disabled:opacity-45"
                  >
                    <Send className="h-3 w-3" />
                    <span>{loading ? 'Updating...' : 'Refine Spec'}</span>
                  </button>
                </form>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
}
