const RAW_API_BASE = (
  import.meta.env.VITE_API_URL || 'http://127.0.0.1:5000/api'
).replace(/\/+$/, '');

const API_BASE = RAW_API_BASE.endsWith('/api')
  ? RAW_API_BASE
  : `${RAW_API_BASE}/api`;

export function getToken() {
  return localStorage.getItem('booknestToken') || '';
}

export async function api(path, options = {}) {
  const headers = { ...(options.headers || {}) };
  const token = getToken();

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const isFormData = options.body instanceof FormData;

  if (!isFormData && options.body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const cleanPath = normalizedPath.replace(/^\/api(?=\/|$)/, '') || '/';

  let response;

  try {
    response = await fetch(`${API_BASE}${cleanPath}`, {
      ...options,
      headers,
    });
  } catch {
    throw new Error('Cannot reach BookNest backend. Make sure Flask is running on port 5000.');
  }

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(
      data.error || data.message || `Request failed (${response.status})`
    );
  }

  return data;
}

export function saveSession(data) {
  localStorage.setItem('booknestToken', data.token);
  localStorage.setItem('currentUser', JSON.stringify(data.user));
}

export function clearSession() {
  localStorage.removeItem('booknestToken');
  localStorage.removeItem('currentUser');
}