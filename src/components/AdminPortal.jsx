import React, { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import { Lock, LogOut, ArrowLeft, ShieldCheck, AlertCircle } from 'lucide-react';
import OwnerDesk from './OwnerDesk';
import { api } from '../api';

export default function AdminPortal({ onNavigateStore }) {
  const [checkingSession, setCheckingSession] = useState(true);
  const [session, setSession] = useState({ authenticated: false, username: '' });
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [orders, setOrders] = useState([]);
  const [products, setProducts] = useState([]);
  const [intakes, setIntakes] = useState([]);
  const [loadingData, setLoadingData] = useState(false);

  const loadAdminData = useCallback(async () => {
    setLoadingData(true);
    try {
      const [ords, prods, ints] = await Promise.all([
        api.getOrders(),
        api.getProducts(true),
        api.getIntakes(),
      ]);
      setOrders(ords);
      setProducts(prods);
      setIntakes(ints);
    } catch (err) {
      if (err.message?.includes('authentication')) {
        setSession({ authenticated: false, username: '' });
      }
    } finally {
      setLoadingData(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await api.getAdminSession();
        if (!active) return;
        setSession(res);
        if (res.authenticated) {
          await loadAdminData();
        }
      } catch {
        if (active) setSession({ authenticated: false, username: '' });
      } finally {
        if (active) setCheckingSession(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [loadAdminData]);

  async function handleLogin(e) {
    e.preventDefault();
    setLoginError('');
    setSubmitting(true);
    try {
      const res = await api.adminLogin(username, password);
      setSession(res);
      setPassword('');
      await loadAdminData();
    } catch (err) {
      setLoginError(err.message || 'Invalid credentials.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleLogout() {
    await api.adminLogout().catch(() => {});
    setSession({ authenticated: false, username: '' });
    setOrders([]);
    setIntakes([]);
  }

  if (checkingSession) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F6F4EE]">
        <div className="flex items-center gap-3 font-mono text-xs uppercase tracking-widest text-ink/55">
          <span className="h-2 w-2 animate-ping rounded-full bg-[#3E5641]" />
          Verifying Admin Session...
        </div>
      </div>
    );
  }

  if (!session.authenticated) {
    return (
      <div className="flex min-h-screen flex-col justify-between bg-[#F6F4EE] px-4 py-8 paper-grain">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between">
          <button
            onClick={onNavigateStore}
            className="inline-flex items-center gap-2 rounded-full border border-ink/15 bg-white/80 px-4 py-2 text-xs font-medium text-ink transition-colors hover:bg-[#ECE8DD]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Storefront
          </button>
          <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-ink/50">
            Bambooship · Restricted Operations
          </span>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          className="mx-auto w-full max-w-md"
        >
          <div className="overflow-hidden rounded-3xl border border-ink/15 bg-[#FAF8F3] shadow-xl">
            <div className="border-b border-ink/10 bg-[#1F2A22] px-7 py-6 text-[#F6F4EE]">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-white/10 text-[#E6C98B]">
                  <Lock className="h-4 w-4" />
                </div>
                <div>
                  <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#E6C98B]">
                    Owner Authentication
                  </span>
                  <h1 className="font-serif text-2xl text-white">Bambooship Admin Portal</h1>
                </div>
              </div>
              <p className="mt-3 text-xs leading-relaxed text-white/70">
                Sign in with your owner credentials to review incoming buyer orders, approve stock allocations, and record grower purchases.
              </p>
            </div>

            <form onSubmit={handleLogin} className="space-y-4 p-7">
              {loginError && (
                <div className="flex items-center gap-2 rounded-xl border border-[#B5533C]/30 bg-[#B5533C]/10 px-3.5 py-2.5 text-xs text-[#B5533C]">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>{loginError}</span>
                </div>
              )}

              <div>
                <label className="block font-mono text-[10px] uppercase tracking-wider text-ink/60">
                  Admin Username
                </label>
                <input
                  required
                  autoFocus
                  autoComplete="username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Enter username"
                  className="mt-1.5 w-full rounded-xl border border-ink/20 bg-white px-4 py-3 text-sm text-ink focus:border-ink/50 focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-mono text-[10px] uppercase tracking-wider text-ink/60">
                  Password
                </label>
                <input
                  required
                  type="password"
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter password"
                  className="mt-1.5 w-full rounded-xl border border-ink/20 bg-white px-4 py-3 text-sm text-ink focus:border-ink/50 focus:outline-none"
                />
              </div>

              <motion.button
                whileTap={{ scale: 0.98 }}
                type="submit"
                disabled={submitting}
                className="mt-2 flex w-full items-center justify-center gap-2 rounded-full bg-[#181A17] px-6 py-3.5 text-xs font-semibold text-[#F6F4EE] transition-colors hover:bg-[#3E5641] disabled:opacity-50"
              >
                <ShieldCheck className="h-4 w-4 text-[#E6C98B]" />
                <span>{submitting ? 'Signing In...' : 'Sign In to Admin Portal'}</span>
              </motion.button>
            </form>
          </div>
        </motion.div>

        <p className="text-center font-mono text-[10px] uppercase tracking-widest text-ink/40">
          Bambooship Wholesale Bamboo Supply · Secured Admin Route (/admin)
        </p>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F4EE] text-[#181A17]">
      <header className="sticky top-0 z-40 border-b border-ink/10 bg-[#1F2A22] text-[#F6F4EE]">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-full border border-white/20 bg-white/10 text-[#E6C98B]">
              <ShieldCheck className="h-4 w-4" />
            </div>
            <div>
              <span className="font-serif text-xl tracking-tight text-white">Bambooship Admin</span>
              <span className="ml-2.5 hidden font-mono text-[10px] uppercase tracking-[0.18em] text-[#E6C98B] sm:inline">
                Signed in as {session.username}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              onClick={onNavigateStore}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/5 px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-white/15"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Storefront
            </button>
            <button
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#B5533C] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#99432F]"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign Out
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {loadingData && orders.length === 0 ? (
          <div className="mx-auto flex max-w-7xl items-center justify-center py-28">
            <div className="font-mono text-xs uppercase tracking-widest text-ink/50">
              Loading Admin Queue...
            </div>
          </div>
        ) : (
          <OwnerDesk
            orders={orders}
            products={products}
            intakes={intakes}
            onRefreshAll={loadAdminData}
          />
        )}
      </main>
    </div>
  );
}
