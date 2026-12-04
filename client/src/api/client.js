export function normalizeApiUrl(input) {
  const cleaned = String(input || '').trim().replace(/\/+$/, '');
  if (!cleaned) return '/api';
  if (cleaned === '/api' || cleaned.endsWith('/api')) return cleaned;
  return `${cleaned}/api`;
}

const DEFAULT_API_BASE = normalizeApiUrl(import.meta.env.VITE_API_BASE_URL || '/api');

export const APP_ROLE =
  String(import.meta.env.VITE_APP_ROLE || 'admin').trim().toLowerCase() === 'viewer'
    ? 'viewer'
    : 'admin';

export const IS_ADMIN = APP_ROLE === 'admin';

export function isNativeApp() {
  return Boolean(typeof window !== 'undefined' && window.Capacitor?.isNativePlatform?.());
}

export function getEffectiveApiBase() {
  const override = (localStorage.getItem('asskg_api_url') || '').trim();
  return override ? normalizeApiUrl(override) : DEFAULT_API_BASE;
}

export function setCustomApiBase(url) {
  const normalized = String(url || '').trim();
  if (!normalized) {
    localStorage.removeItem('asskg_api_url');
    return DEFAULT_API_BASE;
  }
  const finalUrl = normalizeApiUrl(normalized);
  localStorage.setItem('asskg_api_url', finalUrl);
  return finalUrl;
}

function getAdminKey() {
  if (!IS_ADMIN) return '';
  return (
    localStorage.getItem('asskg_admin_key') ||
    import.meta.env.VITE_ADMIN_KEY ||
    ''
  ).trim();
}

export function setCustomAdminKey(key) {
  const cleaned = String(key || '').trim();
  if (!cleaned) {
    localStorage.removeItem('asskg_admin_key');
  } else {
    localStorage.setItem('asskg_admin_key', cleaned);
  }
}

async function request(path, options = {}) {
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  };

  const adminKey = getAdminKey();
  if (adminKey) {
    headers['x-admin-key'] = adminKey;
  }

  const response = await fetch(`${getEffectiveApiBase()}${path}`, {
    ...options,
    headers,
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.error || `Request failed (${response.status})`);
  }
  return data;
}

export const api = {
  getTrips: () => request('/trips'),
  getTripLedger: (tripId) => request(`/trips/${tripId}/ledger`),

  createMember: (payload) =>
    request('/members', { method: 'POST', body: JSON.stringify(payload) }),
  bulkCreateMembers: (payload) =>
    request('/members/bulk', { method: 'POST', body: JSON.stringify(payload) }),
  applyFixedAmount: (payload) =>
    request('/members/apply-fixed', { method: 'POST', body: JSON.stringify(payload) }),
  updateMember: (id, payload) =>
    request(`/members/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  markMemberPaid: (id, payload = {}) =>
    request(`/members/${id}/mark-paid`, { method: 'POST', body: JSON.stringify(payload) }),
  markMemberUnpaid: (id) =>
    request(`/members/${id}/mark-unpaid`, { method: 'POST' }),
  deleteMember: (id) => request(`/members/${id}`, { method: 'DELETE' }),

  createPayment: (payload) =>
    request('/payments', { method: 'POST', body: JSON.stringify(payload) }),
  updatePayment: (id, payload) =>
    request(`/payments/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  deletePayment: (id) => request(`/payments/${id}`, { method: 'DELETE' }),

  createExpense: (payload) =>
    request('/expenses', { method: 'POST', body: JSON.stringify(payload) }),
  updateExpense: (id, payload) =>
    request(`/expenses/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  deleteExpense: (id) => request(`/expenses/${id}`, { method: 'DELETE' }),
};
