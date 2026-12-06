import React from 'react';
import { motion } from 'framer-motion';
import { ShoppingBag, Search, Sparkles } from 'lucide-react';
import { formatCurrency } from '../api';

const NAV_TABS = [
  { id: 'store', label: 'Species Catalog' },
  { id: 'specifier', label: 'AI Specifier' },
  { id: 'tracker', label: 'Order Tracker' },
];

export default function Navbar({
  activeView,
  setActiveView,
  cartCount,
  cartSubtotal,
  onOpenCart,
}) {
  return (
    <header className="sticky top-0 z-40 border-b border-ink/10 bg-[#F6F4EE]/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* Brand Emblem */}
        <button
          onClick={() => setActiveView('store')}
          className="group flex items-center gap-3 text-left focus:outline-none"
        >
          <div className="relative flex h-9 w-9 items-center justify-center rounded-full border border-ink/20 bg-[#1F2A22] text-[#F6F4EE] transition-transform duration-300 group-hover:scale-105">
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.5">
              <circle cx="12" cy="12" r="8" />
              <circle cx="12" cy="12" r="4" />
              <line x1="12" y1="2" x2="12" y2="6" strokeOpacity="0.6" />
              <line x1="12" y1="18" x2="12" y2="22" strokeOpacity="0.6" />
            </svg>
          </div>
          <div>
            <div className="flex items-baseline gap-2">
              <span className="font-serif text-2xl tracking-tight text-ink">KULM</span>
              <span className="hidden font-mono text-[10px] uppercase tracking-[0.2em] text-ink/50 sm:inline">
                Wholesale Supply
              </span>
            </div>
          </div>
        </button>

        {/* Center Segmented Navigation */}
        <nav className="hidden items-center gap-1 rounded-full border border-ink/10 bg-[#ECE8DD]/80 p-1 md:flex">
          {NAV_TABS.map((tab) => {
            const isActive = activeView === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveView(tab.id)}
                className={`relative flex items-center gap-2 rounded-full px-5 py-1.5 text-xs font-medium tracking-wide transition-colors ${
                  isActive ? 'text-[#F6F4EE]' : 'text-ink/70 hover:text-ink'
                }`}
              >
                {isActive && (
                  <motion.span
                    layoutId="nav-active-pill"
                    transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                    className="absolute inset-0 rounded-full bg-[#181A17]"
                  />
                )}
                <span className="relative z-10 flex items-center gap-1.5">
                  {tab.id === 'specifier' && <Sparkles className="h-3.5 w-3.5 text-[#3E5641]" />}
                  {tab.id === 'tracker' && <Search className="h-3.5 w-3.5" />}
                  {tab.label}
                </span>
              </button>
            );
          })}
        </nav>

        {/* Right Actions */}
        <div className="flex items-center gap-2.5">
          {/* Mobile View Switcher */}
          <div className="flex items-center gap-1 md:hidden">
            {NAV_TABS.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveView(tab.id)}
                className={`rounded-full px-3 py-1 text-[11px] font-medium transition-colors ${
                  activeView === tab.id
                    ? 'bg-[#181A17] text-[#F6F4EE]'
                    : 'bg-[#ECE8DD] text-ink/70'
                }`}
              >
                {tab.id === 'store' ? 'Catalog' : tab.id === 'specifier' ? 'AI Spec' : 'Track'}
              </button>
            ))}
          </div>

          <motion.button
            whileTap={{ scale: 0.97 }}
            onClick={onOpenCart}
            className="group relative flex items-center gap-2.5 rounded-full border border-ink/15 bg-[#1F2A22] px-4 py-2 text-xs font-medium text-[#F6F4EE] shadow-sm transition-all hover:bg-[#181A17]"
          >
            <ShoppingBag className="h-3.5 w-3.5 text-[#E6C98B]" />
            <span>Requisition</span>
            {cartCount > 0 ? (
              <span className="flex items-center gap-1.5 border-l border-white/15 pl-2 font-mono text-[11px] tabular-nums text-[#E6C98B]">
                <span>{cartCount}</span>
                <span className="hidden sm:inline text-white/40">·</span>
                <span className="hidden sm:inline text-white">{formatCurrency(cartSubtotal)}</span>
              </span>
            ) : (
              <span className="font-mono text-[10px] text-white/50">0</span>
            )}
          </motion.button>
        </div>
      </div>
    </header>
  );
}
