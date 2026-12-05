import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowUpRight, PackageCheck } from 'lucide-react';
import BambooSpecimen from './BambooSpecimen';
import { formatCurrency } from '../api';

export default function ProductCard({ product, index, onSelect }) {
  const [imgError, setImgError] = useState(false);
  const lowestPrice = product.tiers[product.tiers.length - 1]?.price ?? product.tiers[0].price;
  const basePrice = product.tiers[0]?.price ?? lowestPrice;
  const lowStock = product.stock < product.moq * 2;

  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.96 }}
      transition={{
        duration: 0.45,
        delay: Math.min(index * 0.04, 0.24),
        ease: [0.22, 1, 0.36, 1],
      }}
      onClick={() => onSelect(product)}
      className="group relative flex cursor-pointer flex-col overflow-hidden rounded-2xl border border-ink/12 bg-[#FAF8F3] transition-all duration-300 hover:-translate-y-1 hover:border-ink/30 hover:shadow-[0_20px_40px_-20px_rgba(24,26,23,0.18)]"
    >
      {/* Top Real Photo / Fallback Specimen */}
      <div className="relative aspect-[4/3] w-full overflow-hidden border-b border-ink/10 bg-[#ECE8DD]">
        <div className="h-full w-full transition-transform duration-700 ease-architectural group-hover:scale-[1.06]">
          {product.image && !imgError ? (
            <img
              src={product.image}
              alt={`${product.name} (${product.botanicalName})`}
              loading="lazy"
              onError={() => setImgError(true)}
              className="h-full w-full object-cover"
            />
          ) : (
            <BambooSpecimen
              colorway={product.colorway}
              sku={product.sku}
              diameter={product.diameterRange}
              className="h-full w-full"
            />
          )}
        </div>
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-[#181A17]/50 to-transparent" />
        <span className="pointer-events-none absolute bottom-2.5 left-3 font-mono text-[10px] tracking-wider text-white/90">
          {product.sku}
        </span>

        {/* Top Badges */}
        <div className="pointer-events-none absolute inset-x-3 top-3 flex items-center justify-between gap-2">
          <span className="rounded-full border border-ink/15 bg-[#F6F4EE]/90 px-2.5 py-1 font-mono text-[10px] font-medium uppercase tracking-wider text-ink backdrop-blur-sm">
            {product.grade}
          </span>
          <span
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-mono text-[10px] font-medium backdrop-blur-sm ${
              product.stock === 0
                ? 'bg-[#B5533C] text-white'
                : lowStock
                ? 'bg-[#A67C52]/90 text-white'
                : 'bg-[#1F2A22]/85 text-[#F6F4EE]'
            }`}
          >
            <PackageCheck className="h-3 w-3" />
            {product.stock.toLocaleString()} {product.unit}s
          </span>
        </div>
      </div>

      {/* Card Content */}
      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="font-serif text-sm italic text-ink/60">{product.botanicalName}</p>
            <h3 className="mt-0.5 text-lg font-semibold tracking-tight text-ink transition-colors group-hover:text-[#3E5641]">
              {product.name}
            </h3>
          </div>
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-ink/12 bg-white text-ink/70 transition-all duration-300 group-hover:border-[#181A17] group-hover:bg-[#181A17] group-hover:text-[#F6F4EE]">
            <ArrowUpRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </span>
        </div>

        <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-ink/65">
          {product.description}
        </p>

        {/* Technical Specs Strip */}
        <div className="mt-4 grid grid-cols-2 gap-2 border-y border-ink/10 py-3 font-mono text-[11px]">
          <div>
            <span className="block text-[9px] uppercase tracking-wider text-ink/45">Diameter / Size</span>
            <span className="font-medium text-ink">{product.diameterRange}</span>
          </div>
          <div>
            <span className="block text-[9px] uppercase tracking-wider text-ink/45">Grower Origin</span>
            <span className="truncate block font-medium text-ink">{product.origin}</span>
          </div>
        </div>

        {/* Pricing Footer */}
        <div className="mt-auto flex items-end justify-between pt-4">
          <div>
            <span className="block font-mono text-[10px] uppercase tracking-wider text-ink/45">
              Bulk Tier From
            </span>
            <div className="flex items-baseline gap-1.5">
              <span className="font-mono text-lg font-semibold tabular-nums text-ink">
                {formatCurrency(lowestPrice)}
              </span>
              <span className="text-xs text-ink/55">/ {product.unit}</span>
            </div>
            {lowestPrice < basePrice && (
              <span className="font-mono text-[10px] text-[#3E5641]">
                Lot base {formatCurrency(basePrice)} · MOQ {product.moq}
              </span>
            )}
          </div>

          <span className="rounded-full border border-ink/15 bg-[#ECE8DD] px-3.5 py-1.5 text-xs font-medium text-ink transition-colors group-hover:bg-[#181A17] group-hover:text-[#F6F4EE]">
            Configure Lot
          </span>
        </div>
      </div>
    </motion.article>
  );
}
