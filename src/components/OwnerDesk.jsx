import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  CheckCircle2,
  XCircle,
  Truck,
  Plus,
  Sprout,
  Package,
  ClipboardList,
  AlertTriangle,
  Building2,
} from 'lucide-react';
import { api, formatCurrency } from '../api';

const OWNER_TABS = [
  { id: 'orders', label: 'Order Approvals', icon: ClipboardList },
  { id: 'growers', label: 'Grower Sourcing', icon: Sprout },
  { id: 'catalog', label: 'Catalog & Stock', icon: Package },
];

export default function OwnerDesk({
  orders,
  products,
  intakes,
  onRefreshAll,
}) {
  const [activeTab, setActiveTab] = useState('orders');
  const [orderFilter, setOrderFilter] = useState('ALL');
  const [noteDrafts, setNoteDrafts] = useState({});
  const [busyId, setBusyId] = useState('');
  const [banner, setBanner] = useState({ type: '', text: '' });

  // Grower Intake Form State
  const [intakeForm, setIntakeForm] = useState({
    growerName: '',
    region: '',
    productId: products[0]?.id || '',
    quantity: 100,
    costPerUnit: 8.5,
  });

  // New Product Form State
  const [showNewProduct, setShowNewProduct] = useState(false);
  const [productForm, setProductForm] = useState({
    name: '',
    botanicalName: '',
    category: 'Structural & Framing',
    origin: '',
    diameterRange: '70 – 95 mm',
    wallThickness: '9 – 12 mm',
    unit: 'pole',
    moq: 25,
    stock: 300,
    basePrice: 16.0,
    grade: 'Grade-A Commercial',
    colorway: 'golden-honey',
    description: '',
  });

  const pendingOrders = orders.filter((o) => o.status === 'PENDING_APPROVAL');
  const pendingValue = pendingOrders.reduce((s, o) => s + o.totalAmount, 0);
  const approvedValue = orders
    .filter((o) => o.status === 'APPROVED' || o.status === 'DISPATCHED')
    .reduce((s, o) => s + o.totalAmount, 0);
  const totalYardUnits = products.reduce((s, p) => s + p.stock, 0);

  const visibleOrders = orders.filter((o) =>
    orderFilter === 'ALL' ? true : o.status === orderFilter
  );

  function notify(type, text) {
    setBanner({ type, text });
    setTimeout(() => setBanner({ type: '', text: '' }), 3500);
  }

  async function handleDecision(orderId, status) {
    setBusyId(orderId);
    try {
      await api.decideOrder(orderId, {
        status,
        ownerNotes: noteDrafts[orderId] || '',
      });
      await onRefreshAll();
      notify(
        'success',
        `Order ${orderId} marked ${status.replace('_', ' ').toLowerCase()}.`
      );
    } catch (err) {
      notify('error', err.message);
    } finally {
      setBusyId('');
    }
  }

  async function handleLogIntake(e) {
    e.preventDefault();
    try {
      const res = await api.createIntake(intakeForm);
      setIntakeForm({
        ...intakeForm,
        growerName: '',
        region: '',
      });
      await onRefreshAll();
      notify(
        'success',
        `Logged +${res.intake.quantity} units from ${res.intake.growerName} into ${res.product.name} stock.`
      );
    } catch (err) {
      notify('error', err.message);
    }
  }

  async function handleCreateProduct(e) {
    e.preventDefault();
    try {
      const created = await api.createProduct(productForm);
      setShowNewProduct(false);
      setProductForm({
        name: '',
        botanicalName: '',
        category: 'Structural & Framing',
        origin: '',
        diameterRange: '70 – 95 mm',
        wallThickness: '9 – 12 mm',
        unit: 'pole',
        moq: 25,
        stock: 300,
        basePrice: 16.0,
        grade: 'Grade-A Commercial',
        colorway: 'golden-honey',
        description: '',
      });
      await onRefreshAll();
      notify('success', `Listed "${created.name}" (${created.sku}) on storefront.`);
    } catch (err) {
      notify('error', err.message);
    }
  }

  async function handleQuickStockBump(product, delta) {
    try {
      await api.updateProduct(product.id, { stock: Math.max(0, product.stock + delta) });
      await onRefreshAll();
    } catch (err) {
      notify('error', err.message);
    }
  }

  return (
    <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Header & KPI Strip */}
      <div className="flex flex-col justify-between gap-6 border-b border-ink/10 pb-8 lg:flex-row lg:items-end">
        <div>
          <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#3E5641]">
            Owner Operations & Approval Console
          </span>
          <h1 className="mt-1 font-serif text-4xl text-ink">
            Incoming Agency Orders & Grower Ledger
          </h1>
          <p className="mt-1.5 max-w-2xl text-xs leading-relaxed text-ink/65">
            Review orders placed from the storefront, approve or decline stock allocations, and record bamboo batches purchased directly from growers.
          </p>
        </div>

        {/* Sub-Tab Switcher */}
        <div className="inline-flex rounded-full border border-ink/12 bg-[#ECE8DD] p-1">
          {OWNER_TABS.map((t) => {
            const Icon = t.icon;
            const active = activeTab === t.id;
            return (
              <button
                key={t.id}
                onClick={() => setActiveTab(t.id)}
                className={`relative flex items-center gap-2 rounded-full px-4 py-2 text-xs font-medium transition-colors ${
                  active ? 'text-[#F6F4EE]' : 'text-ink/70 hover:text-ink'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="owner-tab-pill"
                    transition={{ type: 'spring', stiffness: 400, damping: 32 }}
                    className="absolute inset-0 rounded-full bg-[#181A17]"
                  />
                )}
                <span className="relative z-10 flex items-center gap-1.5">
                  <Icon className="h-3.5 w-3.5" />
                  {t.label}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* KPI Metrics */}
      <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-2xl border border-ink/12 bg-[#FAF8F3] p-5">
          <span className="font-mono text-[10px] uppercase tracking-wider text-ink/50">
            Awaiting Approval
          </span>
          <p className="mt-1 font-mono text-3xl font-semibold tabular-nums text-[#B5533C]">
            {pendingOrders.length}
          </p>
          <span className="text-xs text-ink/55">orders needing sign-off</span>
        </div>
        <div className="rounded-2xl border border-ink/12 bg-[#FAF8F3] p-5">
          <span className="font-mono text-[10px] uppercase tracking-wider text-ink/50">
            Pending Value
          </span>
          <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-ink">
            {formatCurrency(pendingValue)}
          </p>
          <span className="text-xs text-ink/55">in review queue</span>
        </div>
        <div className="rounded-2xl border border-ink/12 bg-[#FAF8F3] p-5">
          <span className="font-mono text-[10px] uppercase tracking-wider text-ink/50">
            Approved & Dispatched
          </span>
          <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-[#3E5641]">
            {formatCurrency(approvedValue)}
          </p>
          <span className="text-xs text-ink/55">confirmed sales</span>
        </div>
        <div className="rounded-2xl border border-ink/12 bg-[#FAF8F3] p-5">
          <span className="font-mono text-[10px] uppercase tracking-wider text-ink/50">
            Yard Stock Ready
          </span>
          <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-ink">
            {totalYardUnits.toLocaleString()}
          </p>
          <span className="text-xs text-ink/55">across {products.length} species</span>
        </div>
      </div>

      {/* Feedback Banner */}
      <AnimatePresence>
        {banner.text && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className={`mt-5 rounded-2xl border px-4 py-3 text-xs font-medium ${
              banner.type === 'error'
                ? 'border-[#B5533C]/30 bg-[#B5533C]/10 text-[#B5533C]'
                : 'border-[#3E5641]/30 bg-[#3E5641]/12 text-[#3E5641]'
            }`}
          >
            {banner.text}
          </motion.div>
        )}
      </AnimatePresence>

      {/* TAB 1: ORDER APPROVALS */}
      {activeTab === 'orders' && (
        <div className="mt-6">
          <div className="flex flex-wrap items-center gap-2">
            {[
              { id: 'ALL', label: `All (${orders.length})` },
              { id: 'PENDING_APPROVAL', label: `Pending (${pendingOrders.length})` },
              { id: 'APPROVED', label: 'Approved' },
              { id: 'DISPATCHED', label: 'Dispatched' },
              { id: 'DECLINED', label: 'Declined' },
            ].map((f) => (
              <button
                key={f.id}
                onClick={() => setOrderFilter(f.id)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${
                  orderFilter === f.id
                    ? 'bg-[#181A17] text-[#F6F4EE]'
                    : 'border border-ink/12 bg-white/70 text-ink/70 hover:text-ink'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          <div className="mt-5 space-y-4">
            {visibleOrders.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-ink/20 p-12 text-center text-xs text-ink/60">
                No orders in this filter state.
              </div>
            ) : (
              visibleOrders.map((order) => {
                const stockIssues = order.items.filter((item) => {
                  const prod = products.find((p) => p.id === item.productId);
                  return !prod || prod.stock < item.quantity;
                });

                return (
                  <motion.div
                    layout
                    key={order.id}
                    className="overflow-hidden rounded-2xl border border-ink/15 bg-[#FAF8F3] shadow-sm"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-4 border-b border-ink/10 bg-[#ECE8DD]/55 px-6 py-4">
                      <div className="flex flex-wrap items-center gap-3">
                        <span className="font-mono text-sm font-semibold text-ink">{order.id}</span>
                        <span
                          className={`rounded-full px-2.5 py-0.5 font-mono text-[10px] font-semibold ${
                            order.status === 'PENDING_APPROVAL'
                              ? 'bg-[#B5533C]/15 text-[#B5533C]'
                              : order.status === 'APPROVED'
                              ? 'bg-[#3E5641]/15 text-[#3E5641]'
                              : order.status === 'DISPATCHED'
                              ? 'bg-[#1F2A22] text-[#E6C98B]'
                              : 'bg-ink/10 text-ink/60'
                          }`}
                        >
                          {order.status.replace('_', ' ')}
                        </span>
                        <span className="flex items-center gap-1.5 text-xs font-medium text-ink">
                          <Building2 className="h-3.5 w-3.5 text-ink/50" />
                          {order.buyer.companyName}
                        </span>
                        <span className="text-xs text-ink/55">
                          ({order.buyer.buyerType})
                        </span>
                      </div>

                      <div className="text-right">
                        <span className="font-mono text-base font-semibold tabular-nums text-ink">
                          {formatCurrency(order.totalAmount)}
                        </span>
                        <span className="block font-mono text-[10px] text-ink/45">
                          {new Date(order.createdAt).toLocaleDateString()}
                        </span>
                      </div>
                    </div>

                    <div className="grid gap-6 p-6 lg:grid-cols-12">
                      {/* Buyer Details */}
                      <div className="space-y-1.5 text-xs lg:col-span-4">
                        <p className="font-mono text-[10px] uppercase tracking-wider text-ink/45">
                          Buyer & Delivery Site
                        </p>
                        <p className="font-semibold text-ink">{order.buyer.contactName}</p>
                        <p className="text-ink/70">
                          {order.buyer.email} {order.buyer.phone ? `· ${order.buyer.phone}` : ''}
                        </p>
                        <p className="text-ink/70">{order.buyer.deliveryAddress}</p>
                        {order.buyer.requestedDate && (
                          <p className="font-mono text-[11px] text-[#3E5641]">
                            Requested Delivery: {order.buyer.requestedDate}
                          </p>
                        )}
                        {order.buyer.notes && (
                          <p className="mt-2 rounded-lg bg-[#ECE8DD]/65 p-2.5 italic text-ink/75">
                            "{order.buyer.notes}"
                          </p>
                        )}
                      </div>

                      {/* Ordered Items */}
                      <div className="lg:col-span-5">
                        <p className="mb-2 font-mono text-[10px] uppercase tracking-wider text-ink/45">
                          Requested Bamboo Lots
                        </p>
                        <div className="divide-y divide-ink/10 rounded-xl border border-ink/10 bg-white/80">
                          {order.items.map((item, idx) => (
                            <div key={idx} className="flex items-center justify-between px-3.5 py-2.5 text-xs">
                              <div>
                                <p className="font-medium text-ink">{item.name}</p>
                                <p className="text-[11px] text-ink/55">
                                  {item.length} · {item.treatment} ·{' '}
                                  <span className="font-mono font-semibold text-ink">
                                    {item.quantity} {item.unit}s
                                  </span>
                                </p>
                              </div>
                              <span className="font-mono font-medium tabular-nums text-ink">
                                {formatCurrency(item.lineTotal)}
                              </span>
                            </div>
                          ))}
                        </div>

                        {order.status === 'PENDING_APPROVAL' && stockIssues.length > 0 && (
                          <div className="mt-2 flex items-center gap-1.5 text-[11px] text-[#B5533C]">
                            <AlertTriangle className="h-3.5 w-3.5" />
                            <span>
                              Low yard stock for {stockIssues.map((s) => s.name).join(', ')}. Log grower intake first.
                            </span>
                          </div>
                        )}
                      </div>

                      {/* Owner Action Controls */}
                      <div className="flex flex-col justify-between gap-3 lg:col-span-3">
                        <div>
                          <label className="block font-mono text-[10px] uppercase tracking-wider text-ink/45">
                            Owner Decision Note
                          </label>
                          <input
                            value={noteDrafts[order.id] ?? order.ownerNotes ?? ''}
                            onChange={(e) =>
                              setNoteDrafts({ ...noteDrafts, [order.id]: e.target.value })
                            }
                            placeholder="Dispatch truck / lot note..."
                            className="mt-1.5 w-full rounded-xl border border-ink/15 bg-white px-3 py-2 text-xs text-ink focus:border-ink/40 focus:outline-none"
                          />
                        </div>

                        <div className="flex flex-col gap-2">
                          {order.status === 'PENDING_APPROVAL' && (
                            <>
                              <button
                                disabled={busyId === order.id}
                                onClick={() => handleDecision(order.id, 'APPROVED')}
                                className="flex items-center justify-center gap-1.5 rounded-full bg-[#3E5641] px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#1F2A22] disabled:opacity-50"
                              >
                                <CheckCircle2 className="h-3.5 w-3.5" />
                                Approve & Reserve Stock
                              </button>
                              <button
                                disabled={busyId === order.id}
                                onClick={() => handleDecision(order.id, 'DECLINED')}
                                className="flex items-center justify-center gap-1.5 rounded-full border border-[#B5533C]/35 bg-white px-4 py-2 text-xs font-medium text-[#B5533C] transition-colors hover:bg-[#B5533C]/10 disabled:opacity-50"
                              >
                                <XCircle className="h-3.5 w-3.5" />
                                Decline Order
                              </button>
                            </>
                          )}

                          {order.status === 'APPROVED' && (
                            <button
                              disabled={busyId === order.id}
                              onClick={() => handleDecision(order.id, 'DISPATCHED')}
                              className="flex items-center justify-center gap-1.5 rounded-full bg-[#181A17] px-4 py-2.5 text-xs font-semibold text-[#E6C98B] transition-colors hover:bg-[#3E5641] hover:text-white"
                            >
                              <Truck className="h-3.5 w-3.5" />
                              Mark as Dispatched
                            </button>
                          )}

                          {(order.status === 'DISPATCHED' || order.status === 'DECLINED') && (
                            <div className="rounded-xl bg-[#ECE8DD]/70 px-3 py-2 text-center font-mono text-[10px] text-ink/60">
                              {order.trackingRef ? `Ref: ${order.trackingRef}` : 'Reviewed'}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </motion.div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* TAB 2: GROWER SOURCING LEDGER */}
      {activeTab === 'growers' && (
        <div className="mt-6 grid gap-6 lg:grid-cols-12">
          <div className="rounded-2xl border border-ink/15 bg-[#FAF8F3] p-6 lg:col-span-4">
            <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#3E5641]">
              Record Farmer / Supplier Purchase
            </span>
            <h3 className="mt-1 font-serif text-2xl text-ink">Log Grower Intake</h3>
            <p className="mt-1 text-xs text-ink/60">
              When you buy bamboo lots from regional farmers or cooperatives, log them here to increment live storefront stock.
            </p>

            <form onSubmit={handleLogIntake} className="mt-5 space-y-3.5 text-xs">
              <div>
                <label className="block font-mono text-[10px] uppercase tracking-wider text-ink/60">
                  Grower / Farmer / Co-op Name *
                </label>
                <input
                  required
                  value={intakeForm.growerName}
                  onChange={(e) => setIntakeForm({ ...intakeForm, growerName: e.target.value })}
                  placeholder="e.g. Anand Valley Bamboo Growers"
                  className="mt-1 w-full rounded-xl border border-ink/15 bg-white px-3.5 py-2.5 text-xs focus:border-ink/40 focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-mono text-[10px] uppercase tracking-wider text-ink/60">
                  Village / Region
                </label>
                <input
                  value={intakeForm.region}
                  onChange={(e) => setIntakeForm({ ...intakeForm, region: e.target.value })}
                  placeholder="e.g. Wayanad Highlands"
                  className="mt-1 w-full rounded-xl border border-ink/15 bg-white px-3.5 py-2.5 text-xs focus:border-ink/40 focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-mono text-[10px] uppercase tracking-wider text-ink/60">
                  Bamboo Variety
                </label>
                <select
                  value={intakeForm.productId}
                  onChange={(e) => setIntakeForm({ ...intakeForm, productId: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-ink/15 bg-white px-3.5 py-2.5 text-xs focus:border-ink/40 focus:outline-none"
                >
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} (Stock: {p.stock})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-mono text-[10px] uppercase tracking-wider text-ink/60">
                    Qty Purchased
                  </label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={intakeForm.quantity}
                    onChange={(e) => setIntakeForm({ ...intakeForm, quantity: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-ink/15 bg-white px-3.5 py-2.5 font-mono text-xs focus:border-ink/40 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-mono text-[10px] uppercase tracking-wider text-ink/60">
                    Buy Cost / Unit ($)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    min="0.1"
                    required
                    value={intakeForm.costPerUnit}
                    onChange={(e) => setIntakeForm({ ...intakeForm, costPerUnit: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-ink/15 bg-white px-3.5 py-2.5 font-mono text-xs focus:border-ink/40 focus:outline-none"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="flex w-full items-center justify-center gap-2 rounded-full bg-[#181A17] px-5 py-3 text-xs font-semibold text-[#F6F4EE] transition-colors hover:bg-[#3E5641]"
              >
                <Plus className="h-4 w-4" />
                Add Purchase to Yard Stock
              </button>
            </form>
          </div>

          <div className="rounded-2xl border border-ink/15 bg-[#FAF8F3] p-6 lg:col-span-8">
            <h3 className="font-serif text-2xl text-ink">Recent Grower Procurement Batches</h3>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-ink/10 font-mono text-[10px] uppercase tracking-wider text-ink/50">
                    <th className="pb-3">Batch</th>
                    <th className="pb-3">Grower / Supplier</th>
                    <th className="pb-3">Species</th>
                    <th className="pb-3 text-right">Qty Bought</th>
                    <th className="pb-3 text-right">Buy Cost</th>
                    <th className="pb-3 text-right">Total Paid</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-ink/10">
                  {intakes.map((row) => (
                    <tr key={row.id} className="hover:bg-[#ECE8DD]/35">
                      <td className="py-3 font-mono text-ink/65">
                        {row.id}
                        <span className="block text-[10px]">{row.date}</span>
                      </td>
                      <td className="py-3">
                        <span className="font-semibold text-ink">{row.growerName}</span>
                        <span className="block text-[11px] text-ink/55">{row.region}</span>
                      </td>
                      <td className="py-3 text-ink">{row.productName}</td>
                      <td className="py-3 text-right font-mono font-semibold text-[#3E5641]">
                        +{row.quantity.toLocaleString()}
                      </td>
                      <td className="py-3 text-right font-mono">{formatCurrency(row.costPerUnit)}</td>
                      <td className="py-3 text-right font-mono font-semibold text-ink">
                        {formatCurrency(row.quantity * row.costPerUnit)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: CATALOG & STOCK MANAGER */}
      {activeTab === 'catalog' && (
        <div className="mt-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <h3 className="font-serif text-2xl text-ink">Active Storefront Varieties</h3>
            <button
              onClick={() => setShowNewProduct((v) => !v)}
              className="inline-flex items-center gap-2 rounded-full bg-[#181A17] px-5 py-2.5 text-xs font-semibold text-[#F6F4EE] hover:bg-[#3E5641]"
            >
              <Plus className="h-4 w-4" />
              {showNewProduct ? 'Cancel' : 'List New Bamboo Species'}
            </button>
          </div>

          <AnimatePresence>
            {showNewProduct && (
              <motion.form
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                onSubmit={handleCreateProduct}
                className="mt-5 overflow-hidden rounded-2xl border border-ink/15 bg-[#FAF8F3] p-6"
              >
                <div className="grid gap-4 sm:grid-cols-3 text-xs">
                  <div>
                    <label className="block font-mono text-[10px] uppercase text-ink/55">Product Name *</label>
                    <input
                      required
                      value={productForm.name}
                      onChange={(e) => setProductForm({ ...productForm, name: e.target.value })}
                      placeholder="e.g. Balcooa Heavy Culms"
                      className="mt-1 w-full rounded-xl border border-ink/15 bg-white px-3 py-2"
                    />
                  </div>
                  <div>
                    <label className="block font-mono text-[10px] uppercase text-ink/55">Botanical Name</label>
                    <input
                      value={productForm.botanicalName}
                      onChange={(e) => setProductForm({ ...productForm, botanicalName: e.target.value })}
                      placeholder="e.g. Bambusa balcooa"
                      className="mt-1 w-full rounded-xl border border-ink/15 bg-white px-3 py-2"
                    />
                  </div>
                  <div>
                    <label className="block font-mono text-[10px] uppercase text-ink/55">Category</label>
                    <select
                      value={productForm.category}
                      onChange={(e) => setProductForm({ ...productForm, category: e.target.value })}
                      className="mt-1 w-full rounded-xl border border-ink/15 bg-white px-3 py-2"
                    >
                      <option>Structural & Framing</option>
                      <option>Interior & Architectural</option>
                      <option>Scaffolding & Agro</option>
                      <option>Panels & Slats</option>
                      <option>Craft & Furniture</option>
                    </select>
                  </div>
                  <div>
                    <label className="block font-mono text-[10px] uppercase text-ink/55">Grower Origin</label>
                    <input
                      value={productForm.origin}
                      onChange={(e) => setProductForm({ ...productForm, origin: e.target.value })}
                      placeholder="e.g. Tripura Farmers Guild"
                      className="mt-1 w-full rounded-xl border border-ink/15 bg-white px-3 py-2"
                    />
                  </div>
                  <div>
                    <label className="block font-mono text-[10px] uppercase text-ink/55">Base Lot Price ($)</label>
                    <input
                      type="number"
                      step="0.5"
                      required
                      value={productForm.basePrice}
                      onChange={(e) => setProductForm({ ...productForm, basePrice: e.target.value })}
                      className="mt-1 w-full rounded-xl border border-ink/15 bg-white px-3 py-2 font-mono"
                    />
                  </div>
                  <div>
                    <label className="block font-mono text-[10px] uppercase text-ink/55">Initial Stock</label>
                    <input
                      type="number"
                      required
                      value={productForm.stock}
                      onChange={(e) => setProductForm({ ...productForm, stock: e.target.value })}
                      className="mt-1 w-full rounded-xl border border-ink/15 bg-white px-3 py-2 font-mono"
                    />
                  </div>
                  <div className="sm:col-span-3">
                    <label className="block font-mono text-[10px] uppercase text-ink/55">Description</label>
                    <input
                      value={productForm.description}
                      onChange={(e) => setProductForm({ ...productForm, description: e.target.value })}
                      placeholder="Structural use cases, straightness, curing notes..."
                      className="mt-1 w-full rounded-xl border border-ink/15 bg-white px-3 py-2"
                    />
                  </div>
                </div>
                <div className="mt-4 flex justify-end">
                  <button
                    type="submit"
                    className="rounded-full bg-[#3E5641] px-6 py-2.5 text-xs font-semibold text-white hover:bg-[#1F2A22]"
                  >
                    Publish to Storefront
                  </button>
                </div>
              </motion.form>
            )}
          </AnimatePresence>

          <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {products.map((p) => (
              <div key={p.id} className="rounded-2xl border border-ink/12 bg-[#FAF8F3] p-5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="font-mono text-[10px] text-ink/45">{p.sku}</span>
                    <h4 className="font-semibold text-ink">{p.name}</h4>
                    <p className="text-xs text-ink/55">{p.origin}</p>
                  </div>
                  <span className="rounded-full bg-[#ECE8DD] px-2.5 py-1 font-mono text-[10px] font-medium text-ink">
                    {formatCurrency(p.tiers[0].price)} / {p.unit}
                  </span>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-ink/10 pt-3">
                  <div>
                    <span className="block font-mono text-[10px] uppercase text-ink/45">Current Stock</span>
                    <span className="font-mono text-base font-semibold text-ink">
                      {p.stock.toLocaleString()} {p.unit}s
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => handleQuickStockBump(p, -50)}
                      className="rounded-lg border border-ink/15 bg-white px-2.5 py-1 font-mono text-xs hover:bg-[#ECE8DD]"
                    >
                      -50
                    </button>
                    <button
                      onClick={() => handleQuickStockBump(p, 100)}
                      className="rounded-lg border border-ink/15 bg-white px-2.5 py-1 font-mono text-xs hover:bg-[#3E5641] hover:text-white"
                    >
                      +100
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
