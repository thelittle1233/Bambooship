import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import Navbar from './components/Navbar';
import HeroSection from './components/HeroSection';
import CatalogSection from './components/CatalogSection';
import ProductModal from './components/ProductModal';
import CartDrawer from './components/CartDrawer';
import OrderTracker from './components/OrderTracker';
import ProjectSpecifier from './components/ProjectSpecifier';
import AdminPortal from './components/AdminPortal';
import { api, resolveTierPrice } from './api';

function isAdminPath() {
  const p = window.location.pathname.replace(/\/+$/, '');
  return p === '/admin';
}

export default function App() {
  const [isAdminRoute, setIsAdminRoute] = useState(isAdminPath);
  const [activeView, setActiveView] = useState('store'); // 'store' | 'tracker'
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  const [selectedProduct, setSelectedProduct] = useState(null);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [trackedOrderId, setTrackedOrderId] = useState('');

  const [recentOrderIds, setRecentOrderIds] = useState(() => {
    try {
      const saved = localStorage.getItem('kulm_recent_orders_v1');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [cart, setCart] = useState(() => {
    try {
      const saved = localStorage.getItem('kulm_cart_v1');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    const onPopState = () => setIsAdminRoute(isAdminPath());
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem('kulm_cart_v1', JSON.stringify(cart));
    } catch {
      // ignore storage errors
    }
  }, [cart]);

  useEffect(() => {
    try {
      localStorage.setItem('kulm_recent_orders_v1', JSON.stringify(recentOrderIds));
    } catch {
      // ignore storage errors
    }
  }, [recentOrderIds]);

  const loadStorefrontProducts = useCallback(async () => {
    try {
      const prods = await api.getProducts(false);
      setProducts(prods);
    } catch (err) {
      console.error('Failed loading KULM catalog:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!isAdminRoute) {
      loadStorefrontProducts();
    }
  }, [isAdminRoute, loadStorefrontProducts]);

  function navigateToStore() {
    if (window.location.pathname !== '/') {
      window.history.pushState({}, '', '/');
    }
    setIsAdminRoute(false);
    setActiveView('store');
    loadStorefrontProducts();
  }

  if (isAdminRoute) {
    return <AdminPortal onNavigateStore={navigateToStore} />;
  }

  function handleAddToCart(item, openDrawer = false) {
    const itemKey = `${item.productId}-${item.length}-${item.treatment}`;
    setCart((prev) => {
      const existing = prev.find(
        (c) => `${c.productId}-${c.length}-${c.treatment}` === itemKey
      );
      if (existing) {
        return prev.map((c) =>
          `${c.productId}-${c.length}-${c.treatment}` === itemKey
            ? {
                ...c,
                quantity: Math.min(c.stock, c.quantity + item.quantity),
              }
            : c
        );
      }
      return [...prev, item];
    });

    if (openDrawer) {
      setSelectedProduct(null);
      setIsCartOpen(true);
    }
  }

  function handleAddSpecToCart(items) {
    if (!Array.isArray(items) || items.length === 0) return;
    setCart((prev) => {
      let next = [...prev];
      for (const item of items) {
        const itemKey = `${item.productId}-${item.length}-${item.treatment}`;
        const existingIdx = next.findIndex(
          (c) => `${c.productId}-${c.length}-${c.treatment}` === itemKey
        );
        if (existingIdx !== -1) {
          const existing = next[existingIdx];
          next[existingIdx] = {
            ...existing,
            quantity: Math.min(existing.stock, existing.quantity + item.quantity),
          };
        } else {
          next.push(item);
        }
      }
      return next;
    });
    setIsCartOpen(true);
  }

  function handleUpdateQty(key, nextQty) {
    setCart((prev) =>
      prev.map((c) =>
        `${c.productId}-${c.length}-${c.treatment}` === key
          ? { ...c, quantity: nextQty }
          : c
      )
    );
  }

  function handleRemoveItem(key) {
    setCart((prev) =>
      prev.filter((c) => `${c.productId}-${c.length}-${c.treatment}` !== key)
    );
  }

  const cartSubtotal = cart.reduce((sum, item) => {
    const unitPrice = resolveTierPrice({ tiers: item.tiers }, item.quantity);
    return sum + unitPrice * item.quantity;
  }, 0);

  const totalCulmsReady = products.reduce((sum, p) => sum + p.stock, 0);

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F4EE] text-[#181A17]">
      <Navbar
        activeView={activeView}
        setActiveView={setActiveView}
        cartCount={cart.length}
        cartSubtotal={cartSubtotal}
        onOpenCart={() => setIsCartOpen(true)}
      />

      <main className="flex-1">
        {loading ? (
          <div className="mx-auto flex max-w-7xl items-center justify-center py-32">
            <div className="flex items-center gap-3 font-mono text-xs uppercase tracking-widest text-ink/50">
              <span className="h-2 w-2 animate-ping rounded-full bg-[#3E5641]" />
              Loading KULM Yard Inventory...
            </div>
          </div>
        ) : (
          <AnimatePresence mode="wait">
            {activeView === 'store' && (
              <motion.div
                key="view-store"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.25 }}
              >
                <HeroSection
                  totalCulmsReady={totalCulmsReady}
                  speciesCount={products.length}
                  onBrowseCatalog={() => {
                    document
                      .getElementById('catalog-section')
                      ?.scrollIntoView({ behavior: 'smooth' });
                  }}
                  onOpenSpecifier={() => setActiveView('specifier')}
                  onOpenTracker={() => setActiveView('tracker')}
                />
                <CatalogSection
                  products={products}
                  onSelectProduct={(p) => setSelectedProduct(p)}
                />
              </motion.div>
            )}

            {activeView === 'specifier' && (
              <motion.div
                key="view-specifier"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.25 }}
              >
                <ProjectSpecifier
                  onAddLotToCart={handleAddToCart}
                  onAddAllToCart={handleAddSpecToCart}
                  onBrowseCatalog={() => setActiveView('store')}
                />
              </motion.div>
            )}

            {activeView === 'tracker' && (
              <motion.div
                key="view-tracker"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.25 }}
              >
                <OrderTracker
                  initialOrderId={trackedOrderId}
                  recentOrderIds={recentOrderIds}
                />
              </motion.div>
            )}
          </AnimatePresence>
        )}
      </main>

      {/* Public Storefront Footer */}
      <footer className="border-t border-ink/10 bg-[#ECE8DD]/60 py-10">
        <div className="mx-auto flex max-w-7xl flex-col justify-between gap-6 px-4 sm:flex-row sm:items-center sm:px-6 lg:px-8">
          <div>
            <p className="font-serif text-xl text-ink">KULM Bamboo Procurement House</p>
            <p className="mt-1 text-xs text-ink/60">
              Aggregating graded culms from regional growers for builders, architects, and agencies.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-5 text-xs text-ink/65">
            <button onClick={() => setActiveView('store')} className="hover:text-ink">
              Species Catalog
            </button>
            <button onClick={() => setActiveView('specifier')} className="hover:text-ink">
              AI Specifier
            </button>
            <button onClick={() => setActiveView('tracker')} className="hover:text-ink">
              Order Tracker
            </button>
          </div>
        </div>
      </footer>

      {/* Product Specification & Lot Configurator Modal */}
      {selectedProduct && (
        <ProductModal
          product={selectedProduct}
          onClose={() => setSelectedProduct(null)}
          onAddToCart={handleAddToCart}
        />
      )}

      {/* Requisition Cart & Checkout Drawer */}
      <CartDrawer
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        cart={cart}
        onUpdateQty={handleUpdateQty}
        onRemoveItem={handleRemoveItem}
        onClearCart={() => setCart([])}
        onOrderSubmitted={(newOrder) => {
          setRecentOrderIds((prev) => [newOrder.id, ...prev.filter((id) => id !== newOrder.id)]);
        }}
        onJumpToTracker={(id) => {
          setTrackedOrderId(id);
          setActiveView('tracker');
        }}
      />
    </div>
  );
}
