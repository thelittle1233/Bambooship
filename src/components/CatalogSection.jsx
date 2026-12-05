import React, { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, SlidersHorizontal } from 'lucide-react';
import ProductCard from './ProductCard';

const CATEGORY_SHOWCASE = [
  {
    name: 'Structural & Framing',
    subtitle: 'Heavy Load-Bearing Poles',
    image: '/images/cat-structural-guadua.jpg',
  },
  {
    name: 'Interior & Architectural',
    subtitle: 'Black & Specimen Culms',
    image: '/images/cat-interior-black.jpg',
  },
  {
    name: 'Scaffolding & Agro',
    subtitle: 'High-Tensile Bundled Cane',
    image: '/images/cat-scaffolding-tonkin.jpg',
  },
  {
    name: 'Panels & Slats',
    subtitle: 'Woven Acoustic & Louvers',
    image: '/images/cat-panels-woven.jpg',
  },
  {
    name: 'Craft & Furniture',
    subtitle: 'Bleached & Joinery Cane',
    image: '/images/cat-craft-vulgaris.jpg',
  },
];

export default function CatalogSection({ products, onSelectProduct }) {
  const [selectedCategory, setSelectedCategory] = useState('All Species');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState('featured');

  const categories = useMemo(() => {
    const unique = Array.from(new Set(products.map((p) => p.category)));
    return ['All Species', ...unique];
  }, [products]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    let list = products.filter((p) => {
      const catMatch = selectedCategory === 'All Species' || p.category === selectedCategory;
      const searchMatch =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.botanicalName.toLowerCase().includes(q) ||
        p.origin.toLowerCase().includes(q) ||
        p.grade.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q);
      return catMatch && searchMatch;
    });

    if (sortBy === 'price-asc') {
      list = [...list].sort((a, b) => a.tiers[0].price - b.tiers[0].price);
    } else if (sortBy === 'price-desc') {
      list = [...list].sort((a, b) => b.tiers[0].price - a.tiers[0].price);
    } else if (sortBy === 'stock-desc') {
      list = [...list].sort((a, b) => b.stock - a.stock);
    }
    return list;
  }, [products, selectedCategory, searchQuery, sortBy]);

  return (
    <section id="catalog-section" className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
      {/* Section Header */}
      <div className="flex flex-col justify-between gap-4 border-b border-ink/10 pb-6 md:flex-row md:items-end">
        <div>
          <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-ink/50">
            Curated Timber & Cane Inventory
          </span>
          <h2 className="mt-1 font-serif text-3xl tracking-tight text-ink sm:text-4xl">
            Available Species & Architectural Lots
          </h2>
        </div>

        {/* Search & Sort Controls */}
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative flex-1 sm:w-64 sm:flex-none">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink/40" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search species, SKU, origin..."
              className="w-full rounded-full border border-ink/15 bg-white/80 py-2 pl-9 pr-4 text-xs text-ink placeholder:text-ink/40 focus:border-ink/40 focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-1.5 rounded-full border border-ink/15 bg-white/80 px-3 py-2">
            <SlidersHorizontal className="h-3.5 w-3.5 text-ink/50" />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="bg-transparent text-xs font-medium text-ink focus:outline-none"
            >
              <option value="featured">Featured Lots</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
              <option value="stock-desc">Highest Yard Stock</option>
            </select>
          </div>
        </div>
      </div>

      {/* Visual Category Showcase Strip */}
      <div className="mt-7 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {CATEGORY_SHOWCASE.map((cat) => {
          const isActive = selectedCategory === cat.name;
          const count = products.filter((p) => p.category === cat.name).length;
          return (
            <motion.button
              key={cat.name}
              whileTap={{ scale: 0.98 }}
              onClick={() =>
                setSelectedCategory((prev) => (prev === cat.name ? 'All Species' : cat.name))
              }
              className={`group relative overflow-hidden rounded-2xl border text-left transition-all duration-300 ${
                isActive
                  ? 'border-[#181A17] ring-2 ring-[#181A17] shadow-md'
                  : 'border-ink/12 hover:border-ink/35'
              }`}
            >
              <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#ECE8DD]">
                <img
                  src={cat.image}
                  alt={cat.name}
                  className="h-full w-full object-cover transition-transform duration-700 ease-architectural group-hover:scale-105"
                />
                <div
                  className={`absolute inset-0 transition-opacity ${
                    isActive
                      ? 'bg-gradient-to-t from-[#181A17]/90 via-[#181A17]/35 to-transparent'
                      : 'bg-gradient-to-t from-[#181A17]/80 via-[#181A17]/20 to-transparent'
                  }`}
                />
                <div className="absolute inset-x-3 bottom-2.5 text-[#F6F4EE]">
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-xs font-semibold leading-tight">{cat.name}</span>
                    <span className="rounded-full bg-white/20 px-1.5 py-0.5 font-mono text-[10px] backdrop-blur-sm">
                      {count}
                    </span>
                  </div>
                  <span className="mt-0.5 block text-[10px] text-white/75">{cat.subtitle}</span>
                </div>
              </div>
            </motion.button>
          );
        })}
      </div>

      {/* Category Filter Pills */}
      <div className="mt-6 flex flex-wrap items-center gap-2">
        {categories.map((cat) => {
          const active = selectedCategory === cat;
          return (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`relative rounded-full px-4 py-2 text-xs font-medium transition-colors ${
                active ? 'text-[#F6F4EE]' : 'border border-ink/12 bg-white/60 text-ink/70 hover:text-ink'
              }`}
            >
              {active && (
                <motion.span
                  layoutId="catalog-cat-pill"
                  transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                  className="absolute inset-0 rounded-full bg-[#181A17]"
                />
              )}
              <span className="relative z-10">{cat}</span>
            </button>
          );
        })}
      </div>

      {/* Product Grid */}
      {filteredProducts.length === 0 ? (
        <div className="mt-12 rounded-2xl border border-dashed border-ink/20 bg-[#ECE8DD]/40 p-12 text-center">
          <p className="font-serif text-2xl text-ink">No matching bamboo lots found.</p>
          <p className="mt-1 text-xs text-ink/60">
            Try clearing your search filter or switching categories.
          </p>
          <button
            onClick={() => {
              setSelectedCategory('All Species');
              setSearchQuery('');
            }}
            className="mt-4 rounded-full bg-[#181A17] px-5 py-2 text-xs font-medium text-[#F6F4EE]"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <motion.div
          layout
          className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
        >
          <AnimatePresence mode="popLayout">
            {filteredProducts.map((product, index) => (
              <ProductCard
                key={product.id}
                product={product}
                index={index}
                onSelect={onSelectProduct}
              />
            ))}
          </AnimatePresence>
        </motion.div>
      )}
    </section>
  );
}
