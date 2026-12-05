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
    desc: 'Approved by KULM owner. Yard stock is reserved and preparing for dispatch.',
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
    desc: 'Please check the owner review notes below or adjust your requisition.',
  },
};

export default function OrderTracker({ initialOrderId, recentOrderIds = [] }) {
  const [query, setQuery] = useState(initialOrderId || recentOrderIds[0] || '');
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function lookupOrder(idToFind) {
    const clean = (idToFind || '').trim();
    if (!clean) return;
    setLoading(true);
    setError('');
    try {
      const data = await api.getOrderById(clean);
      setOrder(data);
    } catch (err) {
      setOrder(null);
      setError(err.message || 'Order not found.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    const target = initialOrderId || query;
    if (target) {
      setQuery(target);
      lookupOrder(target);
    }
  }, [initialOrderId]);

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
          Enter your order reference ID (e.g. <span className="font-mono">KLM-2601</span>) to view real-time owner approval status, yard allocation, and dispatch tracking.
        </p>

        {/* Search Bar */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            lookupOrder(query);
          }}
          className="mt-6 flex flex-col gap-3 sm:flex-row"
        >
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-ink/40" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Enter Order Reference (e.g. KLM-2601)"
              className="w-full rounded-full border border-ink/20 bg-white py-3.5 pl-11 pr-5 font-mono text-sm text-ink focus:border-ink/50 focus:outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 rounded-full bg-[#181A17] px-7 py-3.5 text-xs font-semibold text-[#F6F4EE] transition-colors hover:bg-[#3E5641]"
          >
            <span>{loading ? 'Checking...' : 'Check Status'}</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </form>

        {/* Quick Order Chips from this browser session */}
        {recentOrderIds.length > 0 && (
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <span className="font-mono text-[10px] uppercase tracking-wider text-ink/45">
              Your Recent Submissions:
            </span>
            {recentOrderIds.slice(0, 6).map((id) => (
              <button
                key={id}
                onClick={() => {
                  setQuery(id);
                  lookupOrder(id);
                }}
                className={`rounded-full border px-3 py-1 font-mono text-[11px] transition-colors ${
                  order?.id === id
                    ? 'border-[#181A17] bg-[#181A17] text-[#F6F4EE]'
                    : 'border-ink/15 bg-white/70 text-ink/75 hover:border-ink/35'
                }`}
              >
                {id}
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

              <div className="text-right">
                <span className="block font-mono text-[10px] uppercase tracking-wider text-ink/45">
                  Order Total
                </span>
                <span className="font-mono text-2xl font-semibold tabular-nums text-ink">
                  {formatCurrency(order.totalAmount)}
                </span>
              </div>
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
                    sub: order.status === 'DECLINED' ? 'See review note' : 'Lots reserved',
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

              {order.ownerNotes && (
                <div className="mt-5 rounded-xl border border-ink/12 bg-white px-4 py-3 text-xs">
                  <span className="font-mono text-[10px] uppercase tracking-wider text-ink/50">
                    Owner Note ·{' '}
                  </span>
                  <span className="font-medium text-ink">{order.ownerNotes}</span>
                </div>
              )}
            </div>

            {/* Details & Line Items */}
            <div className="grid gap-6 p-6 md:grid-cols-12">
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
            </div>
          </motion.div>
        )}
      </motion.div>
    </section>
  );
}
