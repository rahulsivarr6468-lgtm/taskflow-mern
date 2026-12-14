/**
 * The ONLY module that touches browser storage for auth.
 *
 * Token lives in localStorage (stateless JWT API — no cookies exist).
 * Values are never logged or rendered; the token is only ever sent as an
 * `Authorization: Bearer` header by the API layer. All access is guarded:
 * storage can throw (private mode, quota, disabled cookies) and must never
 * crash the app.
 */

const TOKEN_KEY = "jobtrack_token";
const USER_KEY = "jobtrack_user";

function safeGet(key) {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function safeSet(key, value) {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    /* storage unavailable — session simply won't persist */
  }
}

function safeRemove(key) {
  try {
    window.localStorage.removeItem(key);
  } catch {
    /* ignore */
  }
}

export function getToken() {
  return safeGet(TOKEN_KEY);
}

export function setToken(token) {
  if (token) safeSet(TOKEN_KEY, token);
  else safeRemove(TOKEN_KEY);
}

export function getStoredUser() {
  const raw = safeGet(USER_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function setStoredUser(user) {
  if (user) safeSet(USER_KEY, JSON.stringify(user));
  else safeRemove(USER_KEY);
}

export function clearAuthStorage() {
  safeRemove(TOKEN_KEY);
  safeRemove(USER_KEY);
}
