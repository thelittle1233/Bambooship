import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  Trash2,
  Plus,
  Minus,
  ArrowRight,
  ArrowLeft,
  CheckCircle2,
  FileCheck2,
  AlertCircle,
  Copy,
  Check,
  KeyRound,
} from 'lucide-react';
import { api, resolveTierPrice, formatCurrency } from '../api';

const BUYER_TYPES = [
  'Architecture & Design Agency',
  'Construction Contractor',
  'Hospitality / Resort Developer',
  'Agricultural / Gov Agency',
  'Furniture & Craft Studio',
  'Wholesale Distributor',
];

export default function CartDrawer({
  isOpen,
  onClose,
  cart,
  onUpdateQty,
  onRemoveItem,
  onClearCart,
  onOrderSubmitted,
  onJumpToTracker,
}) {
  const [step, setStep] = useState('cart'); // 'cart' | 'checkout' | 'confirmed'
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [submittedOrder, setSubmittedOrder] = useState(null);
  const [copiedToken, setCopiedToken] = useState(false);

  const [buyer, setBuyer] = useState({
    companyName: '',
    contactName: '',
    buyerType: BUYER_TYPES[0],
    email: '',
    phone: '',
    deliveryAddress: '',
    requestedDate: '',
    notes: '',
  });

  const enrichedCart = cart.map((item) => {
    const unitPrice = resolveTierPrice({ tiers: item.tiers }, item.quantity);
    const lineTotal = unitPrice * item.quantity;
    return { ...item, unitPrice, lineTotal };
  });

  const subtotal = enrichedCart.reduce((sum, i) => sum + i.lineTotal, 0);
  const freightEst = enrichedCart.length ? Math.max(95, Math.min(850, subtotal * 0.065)) : 0;
  const grandTotal = subtotal + freightEst;

  function handleClose() {
    if (step === 'confirmed') {
      setStep('cart');
      setSubmittedOrder(null);
      setCopiedToken(false);
    }
    setError('');
    onClose();
  }

  async function handleCopyTrackingToken() {
    if (!submittedOrder?.trackingToken) return;
    try {
      await navigator.clipboard.writeText(submittedOrder.trackingToken);
      setCopiedToken(true);
      setTimeout(() => setCopiedToken(false), 2500);
    } catch {
      // Ignore clipboard failures in restricted browser contexts
    }
  }

  async function handleSubmitOrder(e) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const payload = {
        buyer,
        items: enrichedCart.map((i) => ({
          productId: i.productId,
          length: i.length,
          treatment: i.treatment,
          quantity: i.quantity,
        })),
      };
      const created = await api.createOrder(payload);
      setSubmittedOrder(created);
      setStep('confirmed');
      onClearCart();
      onOrderSubmitted(created);
    } catch (err) {
      setError(err.message || 'Could not submit order.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={handleClose}
            className="absolute inset-0 bg-[#181A17]/55 backdrop-blur-sm"
          />

          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', stiffness: 360, damping: 36 }}
            className="relative z-10 flex h-full w-full max-w-xl flex-col border-l border-ink/15 bg-[#F6F4EE] shadow-2xl"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-ink/10 px-6 py-4">
              <div>
                <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-ink/50">
                  {step === 'cart'
                    ? 'Active Requisition'
                    : step === 'checkout'
                    ? 'Agency Dispatch Form'
                    : 'Requisition Dispatched'}
                </span>
                <h2 className="font-serif text-2xl text-ink">
                  {step === 'cart'
                    ? 'Your Bamboo Order'
                    : step === 'checkout'
                    ? 'Submit for Owner Approval'
                    : `Order ${submittedOrder?.id}`}
                </h2>
              </div>

              <button
                onClick={handleClose}
                className="flex h-9 w-9 items-center justify-center rounded-full border border-ink/15 text-ink transition-colors hover:bg-[#181A17] hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto px-6 py-5">
              {step === 'confirmed' && submittedOrder ? (
                <motion.div
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="space-y-6 py-4"
                >
                  <div className="rounded-2xl border border-[#3E5641]/25 bg-[#3E5641]/10 p-6">
                    <div className="flex items-center gap-3">
                      <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#3E5641] text-white">
                        <CheckCircle2 className="h-5 w-5" />
                      </div>
                      <div>
                        <span className="font-mono text-[10px] uppercase tracking-widest text-[#3E5641]">
                          Status: Pending Owner Approval
                        </span>
                        <h3 className="font-serif text-2xl text-ink">
                          Requisition {submittedOrder.id} Logged
                        </h3>
                      </div>
                    </div>
                    <p className="mt-3 text-xs leading-relaxed text-ink/75">
                      Your bamboo order has been sent directly to the Bambooship owner desk for stock verification and approval. Once approved, yard allocation and dispatch scheduling begin immediately.
                    </p>
                  </div>

                  <div className="rounded-2xl border border-ink/12 bg-white/70 p-5 text-xs">
                    <div className="flex justify-between border-b border-ink/10 pb-3">
                      <span className="text-ink/55">Buyer / Agency</span>
                      <span className="font-semibold text-ink">{submittedOrder.buyer.companyName}</span>
                    </div>
                    <div className="flex justify-between border-b border-ink/10 py-3">
                      <span className="text-ink/55">Total Lots</span>
                      <span className="font-mono font-medium text-ink">
                        {submittedOrder.items.length} line item(s)
                      </span>
                    </div>
                    <div className="flex justify-between pt-3">
                      <span className="text-ink/55">Estimated Order Value</span>
                      <span className="font-mono text-base font-semibold text-ink">
                        {formatCurrency(submittedOrder.totalAmount)}
                      </span>
                    </div>
                  </div>

                  {submittedOrder.trackingToken && (
                    <div className="rounded-2xl border border-[#A67C52]/30 bg-[#FAF8F3] p-4 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-[#8C662A]">
                          <KeyRound className="h-3.5 w-3.5" />
                          Private Order Tracking Token (Save This)
                        </span>
                        <button
                          type="button"
                          onClick={handleCopyTrackingToken}
                          className="inline-flex items-center gap-1 rounded-full border border-ink/15 bg-white px-2.5 py-1 font-mono text-[10px] font-medium text-ink hover:bg-[#ECE8DD]"
                        >
                          {copiedToken ? (
                            <>
                              <Check className="h-3 w-3 text-[#3E5641]" />
                              Copied
                            </>
                          ) : (
                            <>
                              <Copy className="h-3 w-3" />
                              Copy Token
                            </>
                          )}
                        </button>
                      </div>
                      <p className="mt-2 break-all rounded-xl border border-ink/10 bg-white px-3 py-2 font-mono text-[11px] text-ink select-all">
                        {submittedOrder.trackingToken}
                      </p>
                      <p className="mt-2 text-[11px] leading-relaxed text-ink/65">
                        Keep this token private. It is shown only once and is required alongside your order reference ID ({submittedOrder.id}) to check status updates.
                      </p>
                    </div>
                  )}

                  <div className="flex flex-col gap-2.5 sm:flex-row">
                    <button
                      onClick={() => {
                        const id = submittedOrder.id;
                        const token = submittedOrder.trackingToken || '';
                        handleClose();
                        onJumpToTracker(id, token);
                      }}
                      className="flex flex-1 items-center justify-center gap-2 rounded-full bg-[#181A17] px-5 py-3.5 text-xs font-semibold text-[#F6F4EE] hover:bg-[#3E5641]"
                    >
                      <FileCheck2 className="h-4 w-4" />
                      Track Order Status
                    </button>
                    <button
                      onClick={handleClose}
                      className="flex flex-1 items-center justify-center gap-2 rounded-full border border-ink/20 bg-white px-5 py-3.5 text-xs font-semibold text-ink hover:bg-[#ECE8DD]"
                    >
                      Continue Browsing
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  </div>
                </motion.div>
              ) : enrichedCart.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center py-16 text-center">
                  <div className="flex h-14 w-14 items-center justify-center rounded-full border border-ink/15 bg-[#ECE8DD]">
                    <FileCheck2 className="h-6 w-6 text-ink/50" />
                  </div>
                  <p className="mt-4 font-serif text-2xl text-ink">Your requisition is empty</p>
                  <p className="mt-1 max-w-xs text-xs text-ink/60">
                    Select any bamboo species from the catalog, configure length and treatment, and add lots here.
                  </p>
                </div>
              ) : step === 'cart' ? (
                <div className="space-y-4">
                  {enrichedCart.map((item) => {
                    const key = `${item.productId}-${item.length}-${item.treatment}`;
                    return (
                      <motion.div
                        layout
                        key={key}
                        className="rounded-2xl border border-ink/12 bg-white/80 p-4"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <span className="font-mono text-[10px] text-ink/45">{item.sku}</span>
                            <h4 className="text-sm font-semibold text-ink">{item.name}</h4>
                            <p className="mt-0.5 text-xs text-ink/60">
                              {item.length} · {item.treatment}
                            </p>
                          </div>
                          <button
                            onClick={() => onRemoveItem(key)}
                            className="rounded-full p-1.5 text-ink/40 transition-colors hover:bg-[#B5533C]/10 hover:text-[#B5533C]"
                            aria-label="Remove item"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>

                        <div className="mt-4 flex items-center justify-between border-t border-ink/10 pt-3">
                          <div className="flex items-center rounded-lg border border-ink/15 bg-[#F6F4EE]">
                            <button
                              onClick={() =>
                                onUpdateQty(key, Math.max(item.moq, item.quantity - 10))
                              }
                              className="px-2.5 py-1.5 text-ink/70 hover:text-ink"
                            >
                              <Minus className="h-3 w-3" />
                            </button>
                            <span className="min-w-[44px] text-center font-mono text-xs font-semibold tabular-nums">
                              {item.quantity}
                            </span>
                            <button
                              onClick={() =>
                                onUpdateQty(key, Math.min(item.stock, item.quantity + 10))
                              }
                              className="px-2.5 py-1.5 text-ink/70 hover:text-ink"
                            >
                              <Plus className="h-3 w-3" />
                            </button>
                          </div>

                          <div className="text-right">
                            <span className="block font-mono text-[10px] text-ink/50">
                              {formatCurrency(item.unitPrice)} / {item.unit}
                            </span>
                            <span className="font-mono text-sm font-semibold tabular-nums text-ink">
                              {formatCurrency(item.lineTotal)}
                            </span>
                          </div>
                        </div>
                      </motion.div>
                    );
                  })}
                </div>
              ) : (
                <form id="checkout-form" onSubmit={handleSubmitOrder} className="space-y-4">
                  {error && (
                    <div className="flex items-center gap-2 rounded-xl border border-[#B5533C]/30 bg-[#B5533C]/10 p-3 text-xs text-[#B5533C]">
                      <AlertCircle className="h-4 w-4 shrink-0" />
                      <span>{error}</span>
                    </div>
                  )}

                  <div className="grid gap-3.5 sm:grid-cols-2">
                    <div className="sm:col-span-2">
                      <label className="block font-mono text-[10px] uppercase tracking-wider text-ink/60">
                        Organization / Agency / Company *
                      </label>
                      <input
                        required
                        value={buyer.companyName}
                        onChange={(e) => setBuyer({ ...buyer, companyName: e.target.value })}
                        placeholder="e.g. Studio Arbor Architecture LLP"
                        className="mt-1.5 w-full rounded-xl border border-ink/15 bg-white px-3.5 py-2.5 text-xs text-ink focus:border-ink/50 focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block font-mono text-[10px] uppercase tracking-wider text-ink/60">
                        Contact Person *
                      </label>
                      <input
                        required
                        value={buyer.contactName}
                        onChange={(e) => setBuyer({ ...buyer, contactName: e.target.value })}
                        placeholder="Full name"
                        className="mt-1.5 w-full rounded-xl border border-ink/15 bg-white px-3.5 py-2.5 text-xs text-ink focus:border-ink/50 focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block font-mono text-[10px] uppercase tracking-wider text-ink/60">
                        Buyer Category
                      </label>
                      <select
                        value={buyer.buyerType}
                        onChange={(e) => setBuyer({ ...buyer, buyerType: e.target.value })}
                        className="mt-1.5 w-full rounded-xl border border-ink/15 bg-white px-3.5 py-2.5 text-xs text-ink focus:border-ink/50 focus:outline-none"
                      >
                        {BUYER_TYPES.map((t) => (
                          <option key={t} value={t}>
                            {t}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block font-mono text-[10px] uppercase tracking-wider text-ink/60">
                        Work Email *
                      </label>
                      <input
                        required
                        type="email"
                        value={buyer.email}
                        onChange={(e) => setBuyer({ ...buyer, email: e.target.value })}
                        placeholder="procurement@agency.com"
                        className="mt-1.5 w-full rounded-xl border border-ink/15 bg-white px-3.5 py-2.5 text-xs text-ink focus:border-ink/50 focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block font-mono text-[10px] uppercase tracking-wider text-ink/60">
                        Phone / WhatsApp
                      </label>
                      <input
                        value={buyer.phone}
                        onChange={(e) => setBuyer({ ...buyer, phone: e.target.value })}
                        placeholder="+1 / +91 ..."
                        className="mt-1.5 w-full rounded-xl border border-ink/15 bg-white px-3.5 py-2.5 text-xs text-ink focus:border-ink/50 focus:outline-none"
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label className="block font-mono text-[10px] uppercase tracking-wider text-ink/60">
                        Site / Warehouse Delivery Address *
                      </label>
                      <textarea
                        required
                        rows={2}
                        value={buyer.deliveryAddress}
                        onChange={(e) => setBuyer({ ...buyer, deliveryAddress: e.target.value })}
                        placeholder="Project site or warehouse dock address..."
                        className="mt-1.5 w-full rounded-xl border border-ink/15 bg-white px-3.5 py-2.5 text-xs text-ink focus:border-ink/50 focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block font-mono text-[10px] uppercase tracking-wider text-ink/60">
                        Target Delivery Date
                      </label>
                      <input
                        type="date"
                        value={buyer.requestedDate}
                        onChange={(e) => setBuyer({ ...buyer, requestedDate: e.target.value })}
                        className="mt-1.5 w-full rounded-xl border border-ink/15 bg-white px-3.5 py-2.5 text-xs text-ink focus:border-ink/50 focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block font-mono text-[10px] uppercase tracking-wider text-ink/60">
                        Grading / Unloading Notes
                      </label>
                      <input
                        value={buyer.notes}
                        onChange={(e) => setBuyer({ ...buyer, notes: e.target.value })}
                        placeholder="Optional instructions for owner"
                        className="mt-1.5 w-full rounded-xl border border-ink/15 bg-white px-3.5 py-2.5 text-xs text-ink focus:border-ink/50 focus:outline-none"
                      />
                    </div>
                  </div>
                </form>
              )}
            </div>

            {/* Footer Totals */}
            {enrichedCart.length > 0 && step !== 'confirmed' && (
              <div className="border-t border-ink/10 bg-[#ECE8DD]/65 px-6 py-5">
                <div className="space-y-1.5 text-xs">
                  <div className="flex justify-between text-ink/70">
                    <span>Bamboo Lots Subtotal</span>
                    <span className="font-mono tabular-nums">{formatCurrency(subtotal)}</span>
                  </div>
                  <div className="flex justify-between text-ink/70">
                    <span>Estimated Flatbed Freight</span>
                    <span className="font-mono tabular-nums">{formatCurrency(freightEst)}</span>
                  </div>
                  <div className="flex justify-between border-t border-ink/10 pt-2 text-sm font-semibold text-ink">
                    <span>Total Order Request</span>
                    <span className="font-mono text-base tabular-nums">
                      {formatCurrency(grandTotal)}
                    </span>
                  </div>
                </div>

                <div className="mt-4 flex gap-2.5">
                  {step === 'checkout' && (
                    <button
                      type="button"
                      onClick={() => setStep('cart')}
                      className="flex items-center gap-1.5 rounded-full border border-ink/20 bg-white px-4 py-3 text-xs font-medium text-ink hover:bg-[#ECE8DD]"
                    >
                      <ArrowLeft className="h-3.5 w-3.5" />
                      Back
                    </button>
                  )}

                  {step === 'cart' ? (
                    <button
                      onClick={() => setStep('checkout')}
                      className="flex flex-1 items-center justify-center gap-2 rounded-full bg-[#181A17] px-5 py-3.5 text-xs font-semibold text-[#F6F4EE] transition-colors hover:bg-[#3E5641]"
                    >
                      <span>Proceed to Agency Dispatch Details</span>
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  ) : (
                    <button
                      type="submit"
                      form="checkout-form"
                      disabled={submitting}
                      className="flex flex-1 items-center justify-center gap-2 rounded-full bg-[#3E5641] px-5 py-3.5 text-xs font-semibold text-[#F6F4EE] transition-colors hover:bg-[#1F2A22] disabled:opacity-50"
                    >
                      <span>
                        {submitting ? 'Routing Order to Owner...' : 'Submit Order for Owner Approval'}
                      </span>
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>
            )}
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
