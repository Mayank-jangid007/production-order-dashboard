const BASE = import.meta.env.VITE_API_URL || '/api';

function authHeader() {
  const token = localStorage.getItem('token');
  return token ? { Authorization: `Bearer ${token}` } : {};
}

async function handle(res) {
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error || `Request failed (${res.status})`);
  }
  return res.status === 204 ? null : res.json();
}

export const api = {
  login(email, password) {
    return fetch(`${BASE}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    }).then(handle);
  },
  getOrders({ search = '', status = '', sort = '', page = 1, limit = 20 } = {}) {
    const qs = new URLSearchParams({ search, status, page, limit });
    if (sort) qs.set('sort', sort);
    return fetch(`${BASE}/orders?${qs}`).then(handle);
  },
  getStats() {
    return fetch(`${BASE}/orders/stats`).then(handle);
  },
  createOrder(payload) {
    return fetch(`${BASE}/orders`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...authHeader() },
      body: JSON.stringify(payload),
    }).then(handle);
  },
  updateStatus(id, status) {
    return fetch(`${BASE}/orders/${id}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', ...authHeader() },
      body: JSON.stringify({ status }),
    }).then(handle);
  },
  deleteOrder(id) {
    return fetch(`${BASE}/orders/${id}`, {
      method: 'DELETE',
      headers: { ...authHeader() },
    }).then(handle);
  },
};
