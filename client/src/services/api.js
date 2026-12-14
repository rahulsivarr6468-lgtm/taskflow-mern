import axios from "axios";

/**
 * Single Axios instance for JobTrack. Base URL comes from
 * VITE_API_BASE_URL (default: same-origin /api via the Vite dev proxy,
 * production builds can point it at the deployed API).
 */
const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || "/api",
  timeout: 15000,
});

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
