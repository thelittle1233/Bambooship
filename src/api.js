const API_BASE = '/api';

async function request(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

export const api = {
  getProducts: (includeAll = false) =>
    request(`/products${includeAll ? '?all=true' : ''}`),
  createProduct: (payload) =>
    request('/products', { method: 'POST', body: JSON.stringify(payload) }),
  updateProduct: (id, payload) =>
    request(`/products/${id}`, { method: 'PATCH', body: JSON.stringify(payload) }),

  getOrders: () => request('/orders'),
  getOrderById: (id) => request(`/orders/${encodeURIComponent(id)}`),
  createOrder: (payload) =>
    request('/orders', { method: 'POST', body: JSON.stringify(payload) }),
  decideOrder: (id, payload) =>
    request(`/orders/${encodeURIComponent(id)}/decision`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  getIntakes: () => request('/intakes'),
  createIntake: (payload) =>
    request('/intakes', { method: 'POST', body: JSON.stringify(payload) }),

  getAdminSession: () => request('/admin/session'),
  adminLogin: (username, password) =>
    request('/admin/login', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    }),
  adminLogout: () => request('/admin/logout', { method: 'POST' }),

  getAiStatus: () => request('/ai/status'),
  specifyProject: (payload) =>
    request('/ai/specify', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
};

export function resolveTierPrice(product, quantity) {
  if (!product?.tiers?.length) return 0;
  const sorted = [...product.tiers].sort((a, b) => b.min - a.min);
  const match = sorted.find((t) => quantity >= t.min);
  return match ? match.price : product.tiers[0].price;
}

export function formatCurrency(value) {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number(value) || 0);
}
