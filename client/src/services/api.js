import axios from "axios";
import { getToken, clearAuthStorage } from "./authStorage";

/**
 * Single Axios instance for JobTrack. Base URL comes from
 * VITE_API_BASE_URL (default: same-origin /api via the Vite dev proxy,
 * production builds can point it at the deployed API).
 */
const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || "/api",
  timeout: 15000,
});

/** Window event dispatched when a protected request returns 401. */
export const AUTH_EXPIRED_EVENT = "jobtrack:unauthorized";

// Attach the stored Bearer token (when signed in) to every request.
// The token value itself is never logged.
api.interceptors.request.use((config) => {
  const token = getToken();
  if (token) {
    config.headers = config.headers || {};
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// A 401 from a protected endpoint means the session is expired/invalid:
// clear storage and notify AuthProvider (which routes to Login once).
// Login/register 401s are credential errors, NOT expiry — excluded here.
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error?.response?.status;
    const url = error?.config?.url || "";
    const isAuthEndpoint = url.includes("/auth/");
    if (status === 401 && !isAuthEndpoint) {
      clearAuthStorage();
      window.dispatchEvent(new Event(AUTH_EXPIRED_EVENT));
    }
    return Promise.reject(error);
  }
);

/** Normalize any backend error shape to { field: "message" } strings. */
function normalizeErrors(errors) {
  if (!errors) return null;
  if (Array.isArray(errors)) {
    const out = {};
    errors.forEach((e, i) => {
      if (typeof e === "string") out[`error${i}`] = e;
      else if (e && typeof e === "object") {
        const field = e.field || e.path || `error${i}`;
        out[field] = e.message || String(e);
      }
    });
    return Object.keys(out).length ? out : null;
  }
  if (typeof errors === "object") {
    const out = {};
    for (const [field, value] of Object.entries(errors)) {
      if (typeof value === "string") out[field] = value;
      else if (value && typeof value === "object")
        out[field] = value.message || String(value);
      else if (value != null) out[field] = String(value);
    }
    return Object.keys(out).length ? out : null;
  }
  return null;
}

/** Extract a human-readable message + field errors from an API failure. */
export function apiError(err) {
  const data = err?.response?.data;
  return {
    message:
      data?.message ||
      err?.message ||
      "Could not reach the server. Please try again.",
    errors: normalizeErrors(data?.errors),
    status: err?.response?.status ?? null,
  };
}

// --- Auth ---------------------------------------------------------------------

export async function registerUser(payload) {
  const { data } = await api.post("/auth/register", payload);
  return data; // { success, token, user }
}

export async function loginUser(payload) {
  const { data } = await api.post("/auth/login", payload);
  return data; // { success, token, user }
}

export async function getProfile() {
  const { data } = await api.get("/users/profile");
  return data.user; // note: profile uses _id, auth responses use id
}

// --- Applications -----------------------------------------------------------

export async function listApplications(params = {}) {
  const { data } = await api.get("/applications", { params });
  return data; // { success, count, applications }
}

export async function getApplication(id) {
  const { data } = await api.get(`/applications/${id}`);
  return data.application;
}

export async function createApplication(payload) {
  const { data } = await api.post("/applications", payload);
  return data.application;
}

export async function updateApplication(id, payload) {
  const { data } = await api.patch(`/applications/${id}`, payload);
  return data.application;
}

export async function deleteApplication(id) {
  const { data } = await api.delete(`/applications/${id}`);
  return data;
}

export async function getStats() {
  const { data } = await api.get("/applications/stats");
  return data.stats; // { total, byStatus, upcomingInterviews, recent, ... }
}

export default api;
