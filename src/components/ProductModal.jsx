import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Check, Shield, Ruler, Droplets, MapPin, Plus, Minus, ArrowRight } from 'lucide-react';
import BambooSpecimen from './BambooSpecimen';
import { resolveTierPrice, formatCurrency } from '../api';

export default function ProductModal({ product, onClose, onAddToCart }) {
  const [selectedLength, setSelectedLength] = useState('');
  const [selectedTreatment, setSelectedTreatment] = useState('');
  const [quantity, setQuantity] = useState(25);
  const [addedFeedback, setAddedFeedback] = useState(false);
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    if (product) {
      setSelectedLength(product.lengths[0] || 'Standard');
      setSelectedTreatment(product.treatments[0] || 'Natural');
      setQuantity(product.moq);
      setAddedFeedback(false);
      setImgError(false);
    }
  }, [product]);

  if (!product) return null;

  const safeQty = Math.max(product.moq, Math.min(product.stock || product.moq, Number(quantity) || product.moq));
  const unitPrice = resolveTierPrice(product, safeQty);
  const basePrice = product.tiers[0]?.price || unitPrice;
  const lineTotal = unitPrice * safeQty;
  const savingsPct = basePrice > unitPrice ? Math.round(((basePrice - unitPrice) / basePrice) * 100) : 0;
  const outOfStock = product.stock < product.moq;

  function handleAdd(goToCart = false) {
    if (outOfStock) return;
    onAddToCart(
      {
        productId: product.id,
        sku: product.sku,
        name: product.name,
        botanicalName: product.botanicalName,
        colorway: product.colorway,
        unit: product.unit,
        moq: product.moq,
        stock: product.stock,
        tiers: product.tiers,
        length: selectedLength,
        treatment: selectedTreatment,
        quantity: safeQty,
      },
      goToCart
    );
    if (!goToCart) {
      setAddedFeedback(true);
      setTimeout(() => setAddedFeedback(false), 1800);
    }
  }

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="absolute inset-0 bg-[#181A17]/60 backdrop-blur-sm"
        />

        <motion.div
          initial={{ opacity: 0, scale: 0.96, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.96, y: 20 }}
          transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
          className="relative z-10 grid max-h-[92vh] w-full max-w-4xl overflow-y-auto rounded-3xl border border-ink/15 bg-[#F6F4EE] shadow-2xl lg:grid-cols-12"
        >
          {/* Close Button */}
          <button
            onClick={onClose}
            aria-label="Close product specification"
            className="absolute right-4 top-4 z-20 flex h-9 w-9 items-center justify-center rounded-full border border-ink/15 bg-[#F6F4EE]/90 text-ink transition-colors hover:bg-[#181A17] hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>

          {/* Left Visual & Spec Column */}
          <div className="flex flex-col border-b border-ink/10 bg-[#ECE8DD]/55 p-6 lg:col-span-5 lg:border-b-0 lg:border-r">
            <div className="overflow-hidden rounded-2xl border border-ink/10 bg-[#ECE8DD]">
              {product.image && !imgError ? (
                <img
                  src={product.image}
                  alt={product.name}
                  onError={() => setImgError(true)}
                  className="aspect-[4/3] w-full object-cover"
                />
              ) : (
                <BambooSpecimen
                  colorway={product.colorway}
                  sku={product.sku}
                  diameter={product.diameterRange}
                  className="aspect-[10/7] w-full"
                />
              )}
            </div>

            <div className="mt-5">
              <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-ink/50">
                {product.category}
              </span>
              <h2 className="mt-1 font-serif text-3xl leading-tight text-ink">{product.name}</h2>
              <p className="font-serif text-base italic text-ink/65">{product.botanicalName}</p>
              <p className="mt-3 text-xs leading-relaxed text-ink/70">{product.description}</p>
            </div>

            <div className="mt-5 space-y-2.5 border-t border-ink/10 pt-4 text-xs">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-ink/60">
                  <Ruler className="h-3.5 w-3.5" /> Diameter & Wall
                </span>
                <span className="font-mono font-medium text-ink">
                  {product.diameterRange} / {product.wallThickness}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-ink/60">
                  <Droplets className="h-3.5 w-3.5" /> Moisture Spec
                </span>
                <span className="font-mono font-medium text-ink">{product.moistureContent}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-ink/60">
                  <MapPin className="h-3.5 w-3.5" /> Grower Source
                </span>
                <span className="font-medium text-ink">{product.origin}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-ink/60">
                  <Shield className="h-3.5 w-3.5" /> Yard Availability
                </span>
                <span className="font-mono font-semibold text-[#3E5641]">
                  {product.stock.toLocaleString()} {product.unit}s ready
                </span>
              </div>
            </div>
          </div>

          {/* Right Order Configurator Column */}
          <div className="flex flex-col justify-between p-6 sm:p-8 lg:col-span-7">
            <div className="space-y-6">
              <div>
                <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-ink/50">
                  1 · Select Standard Cut Length
                </p>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {product.lengths.map((len) => {
                    const active = selectedLength === len;
                    return (
                      <button
                        key={len}
                        onClick={() => setSelectedLength(len)}
                        className={`rounded-xl border px-4 py-2 font-mono text-xs font-medium transition-all ${
                          active
                            ? 'border-[#181A17] bg-[#181A17] text-[#F6F4EE]'
                            : 'border-ink/15 bg-white/70 text-ink hover:border-ink/35'
                        }`}
                      >
                        {len}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-ink/50">
                  2 · Select Cure & Treatment Grade
                </p>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {product.treatments.map((treat) => {
                    const active = selectedTreatment === treat;
                    return (
                      <button
                        key={treat}
                        onClick={() => setSelectedTreatment(treat)}
                        className={`rounded-xl border px-3.5 py-2 text-xs font-medium transition-all ${
                          active
                            ? 'border-[#3E5641] bg-[#3E5641] text-[#F6F4EE]'
                            : 'border-ink/15 bg-white/70 text-ink hover:border-ink/35'
                        }`}
                      >
                        {treat}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Volume Tiers */}
              <div>
                <div className="flex items-center justify-between">
                  <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-ink/50">
                    3 · Volume Pricing Tiers (Click to Apply)
                  </p>
                  {savingsPct > 0 && (
                    <span className="rounded-full bg-[#3E5641]/12 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-[#3E5641]">
                      Saving {savingsPct}% vs base lot
                    </span>
                  )}
                </div>

                <div className="mt-2.5 grid grid-cols-3 gap-2.5">
                  {product.tiers.map((tier) => {
                    const isCurrent = unitPrice === tier.price;
                    return (
                      <button
                        key={tier.label}
                        type="button"
                        onClick={() =>
                          setQuantity(Math.min(product.stock || tier.min, Math.max(product.moq, tier.min)))
                        }
                        className={`rounded-xl border p-3 text-left transition-all ${
                          isCurrent
                            ? 'border-[#181A17] bg-[#1F2A22] text-[#F6F4EE] shadow-sm'
                            : 'border-ink/12 bg-white/60 text-ink hover:border-ink/30'
                        }`}
                      >
                        <span
                          className={`block font-mono text-[10px] uppercase ${
                            isCurrent ? 'text-[#E6C98B]' : 'text-ink/50'
                          }`}
                        >
                          {tier.label}
                        </span>
                        <span className="mt-1 block font-mono text-base font-semibold tabular-nums">
                          {formatCurrency(tier.price)}
                        </span>
                        <span
                          className={`block text-[10px] ${
                            isCurrent ? 'text-white/65' : 'text-ink/50'
                          }`}
                        >
                          per {product.unit}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Quantity Input */}
              <div>
                <label className="block font-mono text-[10px] uppercase tracking-[0.2em] text-ink/50">
                  4 · Order Quantity (Min {product.moq} {product.unit}s)
                </label>
                <div className="mt-2.5 flex items-center gap-3">
                  <div className="flex items-center rounded-xl border border-ink/20 bg-white">
                    <button
                      type="button"
                      onClick={() => setQuantity((q) => Math.max(product.moq, Number(q) - 10))}
                      className="px-3.5 py-2.5 text-ink/70 hover:text-ink"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <input
                      type="number"
                      min={product.moq}
                      max={product.stock}
                      value={quantity}
                      onChange={(e) => setQuantity(e.target.value)}
                      onBlur={() => setQuantity(safeQty)}
                      className="w-24 bg-transparent text-center font-mono text-sm font-semibold tabular-nums text-ink focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setQuantity((q) => Math.min(product.stock, Number(q) + 10))
                      }
                      className="px-3.5 py-2.5 text-ink/70 hover:text-ink"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <span className="text-xs text-ink/60">
                    {product.unit}s · Applied rate{' '}
                    <strong className="font-mono text-ink">{formatCurrency(unitPrice)}</strong>
                  </span>
                </div>
              </div>
            </div>

            {/* Bottom Summary & CTA */}
            <div className="mt-8 border-t border-ink/10 pt-5">
              <div className="mb-4 flex items-baseline justify-between">
                <div>
                  <span className="block font-mono text-[10px] uppercase tracking-wider text-ink/50">
                    Estimated Lot Subtotal
                  </span>
                  <span className="text-xs text-ink/60">
                    Subject to owner approval & freight confirmation
                  </span>
                </div>
                <span className="font-mono text-2xl font-semibold tabular-nums text-ink">
                  {formatCurrency(lineTotal)}
                </span>
              </div>

              <div className="flex flex-col gap-2.5 sm:flex-row">
                <motion.button
                  whileTap={{ scale: 0.98 }}
                  disabled={outOfStock}
                  onClick={() => handleAdd(false)}
                  className="flex flex-1 items-center justify-center gap-2 rounded-full border border-ink/20 bg-white px-5 py-3.5 text-xs font-semibold text-ink transition-colors hover:border-ink/40 hover:bg-[#ECE8DD] disabled:opacity-40"
                >
                  {addedFeedback ? (
                    <>
                      <Check className="h-4 w-4 text-[#3E5641]" />
                      <span>Added to Requisition</span>
                    </>
                  ) : (
                    <span>Add Lot to Requisition</span>
                  )}
                </motion.button>

                <motion.button
                  whileTap={{ scale: 0.98 }}
                  disabled={outOfStock}
                  onClick={() => handleAdd(true)}
                  className="flex flex-1 items-center justify-center gap-2 rounded-full bg-[#181A17] px-5 py-3.5 text-xs font-semibold text-[#F6F4EE] transition-colors hover:bg-[#3E5641] disabled:opacity-40"
                >
                  <span>{outOfStock ? 'Out of Yard Stock' : 'Add & Proceed to Order'}</span>
                  <ArrowRight className="h-4 w-4" />
                </motion.button>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
