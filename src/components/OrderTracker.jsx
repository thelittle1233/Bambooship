import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  Search,
  Clock,
  CheckCircle2,
  Truck,
  XCircle,
  FileText,
  ArrowRight,
  KeyRound,
  ShieldCheck,
} from 'lucide-react';
import { api, formatCurrency } from '../api';

const STATUS_META = {
  PENDING_APPROVAL: {
    label: 'Pending Owner Approval',
    badge: 'bg-[#A67C52]/15 text-[#8C662A] border-[#A67C52]/30',
    icon: Clock,
    step: 2,
    desc: 'Your order is in the owner review queue for stock allocation and dispatch verification.',
  },
  APPROVED: {
    label: 'Approved & Allocated',
    badge: 'bg-[#3E5641]/15 text-[#3E5641] border-[#3E5641]/30',
    icon: CheckCircle2,
    step: 3,
    desc: 'Approved by Bambooship owner. Yard stock is reserved and preparing for dispatch.',
  },
  DISPATCHED: {
    label: 'Dispatched to Site',
    badge: 'bg-[#1F2A22] text-[#E6C98B] border-[#1F2A22]',
    icon: Truck,
    step: 4,
    desc: 'Your bamboo lot has departed the depot and is en route to your site.',
  },
  DECLINED: {
    label: 'Declined / Revision Needed',
    badge: 'bg-[#B5533C]/15 text-[#B5533C] border-[#B5533C]/30',
    icon: XCircle,
    step: 3,
    desc: 'Your requisition requires revision or could not be fulfilled as submitted. Contact the Bambooship owner desk for details.',
  },
};

function normalizeRecentEntry(entry) {
  if (typeof entry === 'string') {
    return { id: entry, trackingToken: '' };
  }
  return {
    id: String(entry?.id || ''),
    trackingToken: String(entry?.trackingToken || ''),
  };
}

export default function OrderTracker({
  initialOrderId,
  initialOrderToken = '',
  recentOrderIds = [],
}) {
  const normalizedRecent = recentOrderIds
    .map(normalizeRecentEntry)
    .filter((entry) => entry.id);

  const firstEntry = normalizedRecent[0] || { id: '', trackingToken: '' };

  const [query, setQuery] = useState(initialOrderId || firstEntry.id || '');
  const [tokenInput, setTokenInput] = useState(
    initialOrderToken || (initialOrderId ? '' : firstEntry.trackingToken) || ''
  );
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function lookupOrder(idToFind, tokenToUse) {
    const cleanId = (idToFind || '').trim();
    const cleanToken = (tokenToUse || '').trim();
    if (!cleanId) return;

    if (!cleanToken) {
      setOrder(null);
      setError(
        'Enter your private Tracking Token alongside the Order Reference ID. For older orders placed before tracking tokens were issued, please contact the Bambooship Owner Desk with your order reference and buyer email for verified status.'
      );
      return;
    }

    setLoading(true);
    setError('');
    try {
      const data = await api.getOrderById(cleanId, cleanToken);
      setOrder(data);
    } catch (err) {
      setOrder(null);
      setError(err.message || 'Order reference or tracking token is invalid.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (initialOrderId) {
      const matchingRecent = normalizedRecent.find((e) => e.id === initialOrderId);
      const resolvedToken = initialOrderToken || matchingRecent?.trackingToken || '';
      setQuery(initialOrderId);
      setTokenInput(resolvedToken);
      if (resolvedToken) {
        lookupOrder(initialOrderId, resolvedToken);
      }
    } else if (firstEntry.id && firstEntry.trackingToken) {
      setQuery(firstEntry.id);
      setTokenInput(firstEntry.trackingToken);
      lookupOrder(firstEntry.id, firstEntry.trackingToken);
    }
  }, [initialOrderId, initialOrderToken]);

  const meta = order ? STATUS_META[order.status] || STATUS_META.PENDING_APPROVAL : null;
  const StatusIcon = meta?.icon || Clock;

  return (
    <section className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
      >
        <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-ink/50">
          Requisition Status & Approval Verification
        </span>
        <h1 className="mt-1 font-serif text-4xl text-ink">Track Your Bamboo Order</h1>
        <p className="mt-2 max-w-2xl text-sm text-ink/65">
          Enter your order reference ID (e.g. <span className="font-mono">KLM-2601</span>) and private tracking token to view real-time approval status and dispatch tracking.
        </p>

        {/* Search Bar */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            lookupOrder(query, tokenInput);
          }}
          className="mt-6 grid gap-3 sm:grid-cols-12"
        >
          <div className="relative sm:col-span-4">
            <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-ink/40" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Order ID (e.g. KLM-2601)"
              aria-label="Order Reference ID"
              className="w-full rounded-full border border-ink/20 bg-white py-3.5 pl-11 pr-5 font-mono text-sm text-ink focus:border-ink/50 focus:outline-none"
            />
          </div>
          <div className="relative sm:col-span-5">
            <KeyRound className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-ink/40" />
            <input
              value={tokenInput}
              onChange={(e) => setTokenInput(e.target.value)}
              placeholder="Tracking Token"
              aria-label="Order Tracking Token"
              className="w-full rounded-full border border-ink/20 bg-white py-3.5 pl-11 pr-5 font-mono text-sm text-ink focus:border-ink/50 focus:outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="sm:col-span-3 inline-flex items-center justify-center gap-2 rounded-full bg-[#181A17] px-7 py-3.5 text-xs font-semibold text-[#F6F4EE] transition-colors hover:bg-[#3E5641]"
          >
            <span>{loading ? 'Checking...' : 'Check Status'}</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </form>

        {/* Quick Order Chips from this browser session */}
        {normalizedRecent.length > 0 && (
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <span className="font-mono text-[10px] uppercase tracking-wider text-ink/45">
              Your Recent Submissions:
            </span>
            {normalizedRecent.slice(0, 6).map((entry) => (
              <button
                key={entry.id}
                onClick={() => {
                  setQuery(entry.id);
                  setTokenInput(entry.trackingToken);
                  lookupOrder(entry.id, entry.trackingToken);
                }}
                className={`rounded-full border px-3 py-1 font-mono text-[11px] transition-colors ${
                  order?.id === entry.id
                    ? 'border-[#181A17] bg-[#181A17] text-[#F6F4EE]'
                    : 'border-ink/15 bg-white/70 text-ink/75 hover:border-ink/35'
                }`}
              >
                {entry.id}
              </button>
            ))}
          </div>
        )}

        {error && (
          <div className="mt-8 rounded-2xl border border-[#B5533C]/25 bg-[#B5533C]/10 p-6 text-sm text-[#B5533C]">
            {error}
          </div>
        )}

        {order && meta && (
          <motion.div
            key={order.id}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="mt-8 overflow-hidden rounded-3xl border border-ink/15 bg-[#FAF8F3] shadow-sm"
          >
            {/* Status Banner */}
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-ink/10 bg-[#ECE8DD]/60 px-6 py-5">
              <div>
                <div className="flex items-center gap-3">
                  <span className="font-mono text-lg font-semibold text-ink">{order.id}</span>
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 font-mono text-[11px] font-medium ${meta.badge}`}
                  >
                    <StatusIcon className="h-3.5 w-3.5" />
                    {meta.label}
                  </span>
                </div>
                <p className="mt-1.5 text-xs text-ink/70">{meta.desc}</p>
              </div>

              {typeof order.totalAmount === 'number' ? (
                <div className="text-right">
                  <span className="block font-mono text-[10px] uppercase tracking-wider text-ink/45">
                    Order Total
                  </span>
                  <span className="font-mono text-2xl font-semibold tabular-nums text-ink">
                    {formatCurrency(order.totalAmount)}
                  </span>
                </div>
              ) : (
                <div className="text-right">
                  <span className="block font-mono text-[10px] uppercase tracking-wider text-ink/45">
                    Tracking Reference
                  </span>
                  <span className="font-mono text-sm font-semibold text-ink">
                    {order.trackingRef || 'Pending Allocation'}
                  </span>
                </div>
              )}
            </div>

            {/* 4-Stage Visual Pipeline */}
            <div className="border-b border-ink/10 px-6 py-6">
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                {[
                  { num: 1, title: 'Submitted', sub: 'Requisition logged' },
                  { num: 2, title: 'Owner Review', sub: 'Stock & grade check' },
                  {
                    num: 3,
                    title: order.status === 'DECLINED' ? 'Declined' : 'Approved',
                    sub: order.status === 'DECLINED' ? 'Revision needed' : 'Lots reserved',
                  },
                  { num: 4, title: 'Dispatched', sub: order.trackingRef || 'Awaiting carrier' },
                ].map((stage) => {
                  const reached = meta.step >= stage.num;
                  const isDeclined = order.status === 'DECLINED' && stage.num === 3;
                  return (
                    <div key={stage.num} className="relative flex items-start gap-3">
                      <div
                        className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full font-mono text-xs font-semibold ${
                          isDeclined
                            ? 'bg-[#B5533C] text-white'
                            : reached
                            ? 'bg-[#3E5641] text-white'
                            : 'border border-ink/20 bg-white text-ink/40'
                        }`}
                      >
                        {stage.num}
                      </div>
                      <div>
                        <p
                          className={`text-xs font-semibold ${
                            reached ? 'text-ink' : 'text-ink/45'
                          }`}
                        >
                          {stage.title}
                        </p>
                        <p className="font-mono text-[10px] text-ink/55">{stage.sub}</p>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-ink/10 bg-white/80 px-4 py-3 text-xs text-ink/70">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 text-[#3E5641]" />
                  <span>
                    Public tracking shows status and dispatch details only to protect buyer privacy.
                  </span>
                </div>
                <div className="font-mono text-[11px] text-ink/60">
                  {order.createdAt ? `Logged: ${new Date(order.createdAt).toLocaleDateString()}` : ''}
                  {order.reviewedAt ? ` · Reviewed: ${new Date(order.reviewedAt).toLocaleDateString()}` : ''}
                </div>
              </div>

              {order.ownerNotes && (
                <div className="mt-4 rounded-xl border border-ink/12 bg-white px-4 py-3 text-xs">
                  <span className="font-mono text-[10px] uppercase tracking-wider text-ink/50">
                    Owner Note ·{' '}
                  </span>
                  <span className="font-medium text-ink">{order.ownerNotes}</span>
                </div>
              )}
            </div>

            {/* Full Details (shown only for authenticated admin responses) */}
            {(order.buyer || (Array.isArray(order.items) && order.items.length > 0)) && (
              <div className="grid gap-6 p-6 md:grid-cols-12">
                {order.buyer && (
                  <div className="space-y-3 text-xs md:col-span-5">
                    <h3 className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-ink/50">
                      <FileText className="h-3.5 w-3.5" /> Buyer & Delivery Manifest
                    </h3>
                    <div className="rounded-2xl border border-ink/10 bg-white/75 p-4 space-y-2">
                      <p className="font-semibold text-sm text-ink">{order.buyer.companyName}</p>
                      <p className="text-ink/70">
                        {order.buyer.contactName} · {order.buyer.buyerType}
                      </p>
                      <p className="text-ink/70">{order.buyer.deliveryAddress}</p>
                      {order.buyer.requestedDate && (
                        <p className="font-mono text-[11px] text-ink/60">
                          Target Date: {order.buyer.requestedDate}
                        </p>
                      )}
                    </div>
                  </div>
                )}

                {Array.isArray(order.items) && order.items.length > 0 && (
                  <div className="space-y-3 md:col-span-7">
                    <h3 className="font-mono text-[10px] uppercase tracking-wider text-ink/50">
                      Ordered Bamboo Lots
                    </h3>
                    <div className="divide-y divide-ink/10 rounded-2xl border border-ink/10 bg-white/75">
                      {order.items.map((item, idx) => (
                        <div key={idx} className="flex items-center justify-between px-4 py-3 text-xs">
                          <div>
                            <p className="font-semibold text-ink">{item.name}</p>
                            <p className="text-ink/60">
                              {item.length} · {item.treatment} ·{' '}
                              <span className="font-mono">
                                {item.quantity} {item.unit}s × {formatCurrency(item.unitPrice)}
                              </span>
                            </p>
                          </div>
                          <span className="font-mono font-semibold tabular-nums text-ink">
                            {formatCurrency(item.lineTotal)}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </motion.div>
        )}

        <p className="mt-6 text-xs text-ink/55">
          Need status on an older requisition placed before tracking tokens were issued? Contact the Bambooship Owner Desk with your order reference ID and buyer email for manual verification.
        </p>
      </motion.div>
    </section>
  );
}
