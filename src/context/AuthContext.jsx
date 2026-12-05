import { createContext, useCallback, useContext, useEffect, useState } from 'react';

const AuthContext = createContext(null);
const TOKEN_KEY = 'nyay-saathi-token';
const API_BASE = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');

export async function apiRequest(path, { token, body, signal, method = body ? 'POST' : 'GET' } = {}) {
  const headers = {};
  if (body) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = `Bearer ${token}`;

  const response = await fetch(`${API_BASE}/api${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
    signal,
    cache: 'no-store',
  });
  const data = await response.json().catch(() => null);
  if (response.ok && data !== null) return data;

  const detail = data?.detail;
  const message = Array.isArray(detail)
    ? detail.map(({ loc, msg }) => `${loc.at(-1)}: ${msg}`).join(' ')
    : typeof detail === 'string' ? detail : 'The server is unavailable. Try again.';
  throw Object.assign(new Error(message), { status: response.status });
}

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => sessionStorage.getItem(TOKEN_KEY));
  const [session, setSession] = useState(null);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);

  const logout = useCallback(() => {
    sessionStorage.removeItem(TOKEN_KEY);
    setToken(null);
    setSession(null);
    setError('');
  }, []);

  useEffect(() => {
    if (!token) return;
    const controller = new AbortController();
    let expiryTimer;

    async function restore() {
      try {
        const user = await apiRequest('/auth/me', { token, signal: controller.signal });
        if (controller.signal.aborted) return;
        const payload = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
        const remaining = JSON.parse(atob(payload)).exp * 1000 - Date.now();
        if (remaining <= 0) {
          logout();
          return;
        }
        setSession({ token, user });
        expiryTimer = window.setTimeout(logout, remaining);
      } catch (error) {
        if (controller.signal.aborted) return;
        if (error.status === 401) logout();
        else setError('Could not verify your session. Try again.');
      }
    }

    restore();
    return () => {
      controller.abort();
      window.clearTimeout(expiryTimer);
    };
  }, [token, attempt, logout]);

  async function login(credentials) {
    const { access_token } = await apiRequest('/auth/login', { body: credentials });
    sessionStorage.setItem(TOKEN_KEY, access_token);
    setError('');
    setToken(access_token);
  }

  function retry() {
    setError('');
    setAttempt((previous) => previous + 1);
  }

  const user = session?.token === token ? session?.user : null;

  return (
    <AuthContext.Provider value={{ user, token, checking: Boolean(token && !user && !error), error, retry, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
