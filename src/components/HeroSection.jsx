import React from 'react';
import { motion } from 'framer-motion';
import { ArrowDownRight, CheckCircle2, Layers, Truck, Sparkles } from 'lucide-react';

export default function HeroSection({
  totalCulmsReady,
  speciesCount,
  onBrowseCatalog,
  onOpenSpecifier,
  onOpenTracker,
}) {
  return (
    <section className="relative overflow-hidden border-b border-ink/10 paper-grain">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8 lg:py-20">
        <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-12">
          {/* Editorial Left Column */}
          <div className="lg:col-span-7">
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
              className="mb-5 inline-flex items-center gap-2.5 rounded-full border border-ink/15 bg-[#ECE8DD]/80 px-3.5 py-1.5"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-[#3E5641]" />
              <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-ink/75">
                Direct Grower Aggregation · Commercial & Agency Supply
              </span>
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.65, delay: 0.06, ease: [0.22, 1, 0.36, 1] }}
              className="font-serif text-4xl leading-[1.03] tracking-tight text-ink sm:text-6xl lg:text-[4.25rem]"
            >
              Graded architectural bamboo,{' '}
              <span className="italic text-[#3E5641]">sourced from growers</span> and delivered at scale.
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.65, delay: 0.14, ease: [0.22, 1, 0.36, 1] }}
              className="mt-6 max-w-xl text-base leading-relaxed text-ink/70 sm:text-lg"
            >
              We aggregate mature culms directly from regional smallholder groves, kiln-cure and grade every batch, and fulfill pallet-to-container requisitions for architecture firms, builders, and agencies — with direct owner sign-off on every order.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.22, ease: [0.22, 1, 0.36, 1] }}
              className="mt-8 flex flex-wrap items-center gap-3.5"
            >
              <button
                onClick={onBrowseCatalog}
                className="group inline-flex items-center gap-2.5 rounded-full bg-[#181A17] px-6 py-3.5 text-sm font-medium text-[#F6F4EE] transition-all duration-300 hover:bg-[#3E5641]"
              >
                <span>Browse Bamboo Catalog</span>
                <ArrowDownRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:translate-y-0.5" />
              </button>

              <button
                onClick={onOpenSpecifier}
                className="inline-flex items-center gap-2 rounded-full border border-[#3E5641]/30 bg-[#3E5641]/10 px-5 py-3.5 text-sm font-medium text-[#2A3D2C] transition-colors hover:border-[#3E5641] hover:bg-[#3E5641] hover:text-[#F6F4EE]"
              >
                <Sparkles className="h-4 w-4" />
                <span>AI Project Specifier</span>
              </button>

              <button
                onClick={onOpenTracker}
                className="inline-flex items-center gap-2 rounded-full border border-ink/20 bg-transparent px-5 py-3.5 text-sm font-medium text-ink transition-colors hover:border-ink/40 hover:bg-[#ECE8DD]"
              >
                <span>Track Existing Order</span>
              </button>
            </motion.div>

            {/* 3-Step Procurement Flow Strip */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.7, delay: 0.32 }}
              className="mt-10 grid grid-cols-1 gap-4 border-t border-ink/10 pt-6 sm:grid-cols-3"
            >
              <div className="flex items-start gap-2.5">
                <Layers className="mt-0.5 h-4 w-4 shrink-0 text-[#3E5641]" />
                <div>
                  <p className="text-xs font-semibold text-ink">1. Select Species & Lot</p>
                  <p className="text-xs text-ink/60">Choose length, treatment & volume tier.</p>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#A67C52]" />
                <div>
                  <p className="text-xs font-semibold text-ink">2. Direct Owner Review</p>
                  <p className="text-xs text-ink/60">Orders route straight to us for approval.</p>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <Truck className="mt-0.5 h-4 w-4 shrink-0 text-[#181A17]" />
                <div>
                  <p className="text-xs font-semibold text-ink">3. Yard Allocation</p>
                  <p className="text-xs text-ink/60">Stock reserved & dispatched to site.</p>
                </div>
              </div>
            </motion.div>
          </div>

          {/* Architectural Right Visual Plate */}
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 0.75, delay: 0.12, ease: [0.22, 1, 0.36, 1] }}
            className="lg:col-span-5"
          >
            <div className="relative rounded-2xl border border-ink/15 bg-[#1F2A22] p-6 text-[#F6F4EE] shadow-xl">
              {/* Top Spec Header */}
              <div className="flex items-center justify-between border-b border-white/10 pb-4">
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#E6C98B]">
                    Live Yard Ledger
                  </p>
                  <p className="mt-0.5 font-serif text-xl text-white">
                    Central Timber & Culm Depot
                  </p>
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-2.5 py-1 font-mono text-[10px] text-[#A8C29F]">
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#A8C29F]" />
                  IN STOCK
                </span>
              </div>

              {/* Architectural Yard Photograph */}
              <div className="group my-5 overflow-hidden rounded-xl border border-white/10 bg-[#18211B] relative">
                <img
                  src="/images/cat-structural-moso.jpg"
                  alt="Stacked graded Moso structural bamboo culms at KULM yard"
                  className="aspect-[4/3] w-full object-cover transition-transform duration-700 ease-architectural group-hover:scale-[1.04]"
                />
                <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#181A17]/85 via-[#181A17]/30 to-transparent p-3.5">
                  <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#E6C98B]">
                    Lot #ANJ-2026 · Kiln-Cured Structural Stock
                  </span>
                </div>
              </div>

              {/* Live Metrics */}
              <div className="grid grid-cols-3 gap-3 border-t border-white/10 pt-4">
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-wider text-white/50">
                    Yard Stock
                  </p>
                  <p className="mt-1 font-mono text-lg font-medium tabular-nums text-white">
                    {totalCulmsReady.toLocaleString()}
                  </p>
                  <p className="text-[11px] text-white/50">graded units</p>
                </div>
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-wider text-white/50">
                    Active Lines
                  </p>
                  <p className="mt-1 font-mono text-lg font-medium tabular-nums text-[#E6C98B]">
                    {speciesCount}
                  </p>
                  <p className="text-[11px] text-white/50">species & panels</p>
                </div>
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-wider text-white/50">
                    Approval SLA
                  </p>
                  <p className="mt-1 font-mono text-lg font-medium tabular-nums text-white">
                    &lt; 4h
                  </p>
                  <p className="text-[11px] text-white/50">owner review</p>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
