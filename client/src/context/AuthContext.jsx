import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import {
  getStoredUser,
  getToken,
  setToken as persistToken,
  setStoredUser,
  clearAuthStorage,
} from "../services/authStorage";
import {
  AUTH_EXPIRED_EVENT,
  getProfile,
  loginUser,
  registerUser,
} from "../services/api";

const AuthContext = createContext(null);

/** Normalize both backend user shapes: auth returns `id`, profile `_id`. */
function normalizeUser(user) {
  if (!user) return null;
  return {
    id: String(user.id ?? user._id ?? ""),
    name: user.name ?? "",
    email: user.email ?? "",
    createdAt: user.createdAt ?? null,
  };
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => normalizeUser(getStoredUser()));
  const [token, setTokenState] = useState(() => getToken());
  const [loading, setLoading] = useState(true);

  const clearSession = useCallback(() => {
    clearAuthStorage();
    setTokenState(null);
    setUser(null);
  }, []);

  const applySession = useCallback((sessionToken, rawUser) => {
    const normalized = normalizeUser(rawUser);
    persistToken(sessionToken);
    setStoredUser(normalized);
    setTokenState(sessionToken);
    setUser(normalized);
  }, []);

  // Hydration: if a token was stored from a previous visit, validate it
  // against the backend. Rejected token => clear silently (guards route
  // to Login). Other failures (network/server down) also clear so the user
  // gets a deterministic Login page instead of a half-broken app; a fresh
  // sign-in is always one form away. Token values are never logged.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      if (!getToken()) {
        setLoading(false);
        return;
      }
      try {
        const profile = await getProfile();
        if (!cancelled) {
          const normalized = normalizeUser(profile);
          setStoredUser(normalized);
          setTokenState(getToken());
          setUser(normalized);
        }
      } catch {
        if (!cancelled) clearSession();
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [clearSession]);

  // Protected-endpoint 401 (expired/invalid token) dispatched by api.js.
  useEffect(() => {
    const onExpired = () => clearSession();
    window.addEventListener(AUTH_EXPIRED_EVENT, onExpired);
    return () => window.removeEventListener(AUTH_EXPIRED_EVENT, onExpired);
  }, [clearSession]);

  const login = useCallback(
    async (email, password) => {
      const data = await loginUser({ email, password });
      applySession(data.token, data.user);
      return normalizeUser(data.user);
    },
    [applySession]
  );

  const register = useCallback(
    async (name, email, password) => {
      const data = await registerUser({ name, email, password });
      applySession(data.token, data.user);
      return normalizeUser(data.user);
    },
    [applySession]
  );

  const logout = useCallback(() => {
    clearSession();
  }, [clearSession]);

  const value = useMemo(
    () => ({
      user,
      token,
      loading,
      isAuthenticated: Boolean(token && user),
      login,
      register,
      logout,
    }),
    [user, token, loading, login, register, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within <AuthProvider>");
  return ctx;
}
