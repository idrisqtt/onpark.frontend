import React, {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { getLang as i18nGetLang, setLang as i18nSetLang } from "../lib/i18n";
import { loginWithTelegram } from "../api/authApi";
import { getProfile, updateProfile } from "../api/profileApi";

// safest way to read localStorage
function getInitialToken() {
  try {
    return localStorage.getItem("onpark_auth_token");
  } catch {
    return null;
  }
}

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [lang, setLangState] = useState(i18nGetLang());
  const [user, setUser] = useState(null); // profile from backend
  const [token, setToken] = useState(getInitialToken);
  const [isAuthenticated, setIsAuthenticated] = useState(Boolean(getInitialToken()));
  const [loading, setLoading] = useState(true); // auth loading

  // Sync lang with i18n + window events (your old Store logic)
  useEffect(() => {
    const onChange = () => setLangState(i18nGetLang());
    window.addEventListener("i18n:change", onChange);
    window.addEventListener("storage", onChange);
    return () => {
      window.removeEventListener("i18n:change", onChange);
      window.removeEventListener("storage", onChange);
    };
  }, []);

  // Helper: set language both in i18n and in state
  const setLang = (langCode) => {
    const v = i18nSetLang(langCode);
    setLangState(v);
  };

  // Helper: persist token and update axios headers (via interceptor)
  const applyToken = (newToken) => {
    setToken(newToken);
    setIsAuthenticated(Boolean(newToken));
    try {
      if (newToken) {
        localStorage.setItem("onpark_auth_token", newToken);
      } else {
        localStorage.removeItem("onpark_auth_token");
      }
    } catch {
      // ignore
    }
  };

  const logout = () => {
    applyToken(null);
    setUser(null);
  };

  // Core: bootstrap auth on app start
  useEffect(() => {
    let cancelled = false;

    const bootstrapAuth = async () => {
      setLoading(true);

      try {
        // Case 1: we already have a token -> try get profile
        if (token) {
          try {
            const res = await getProfile(); // GET /profile/me with JWT
            if (!cancelled) {
              setUser(res.data);
              setIsAuthenticated(true);
              setLoading(false);
            }
            return;
          } catch (err) {
            console.warn("Stored token invalid, falling back to Telegram auth", err);
            // fall through to Telegram auth
            applyToken(null);
          }
        }

        // Case 2: no valid token -> try Telegram auth
        const tg = window.Telegram?.WebApp;
        const initData = tg?.initData;

        if (!tg || !initData) {
          console.warn("Not running inside Telegram WebApp, cannot authenticate");
          if (!cancelled) {
            setIsAuthenticated(false);
            setLoading(false);
          }
          return;
        }

        const authRes = await loginWithTelegram(initData);
        if (cancelled) return;

        const data = authRes.data; // should contain token + profile fields
        if (data.token) {
          applyToken(data.token);
        }

        // Either trust profile from auth response or refresh from /profile/me
        try {
          const profileRes = await getProfile();
          if (!cancelled) {
            setUser(profileRes.data);
          }
        } catch {
          // fallback: use data from auth if profile fetch fails
          if (!cancelled) {
            setUser(data);
          }
        }

        if (!cancelled) {
          setIsAuthenticated(true);
          setLoading(false);
        }
      } catch (err) {
        console.error("Auth bootstrap failed", err);
        if (!cancelled) {
          logout();
          setLoading(false);
        }
      }
    };

    bootstrapAuth();

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); // run once on mount

  // Update profile helper
  const saveProfile = async (changes) => {
    const res = await updateProfile(changes); // PUT /profile/me
    setUser(res.data);
    return res.data;
  };

  // Retry Telegram auth (e.g. when user taps "Register" / "Войти" and first attempt failed)
  const retryAuth = async () => {
    const tg = window.Telegram?.WebApp;
    const initData = tg?.initData;
    if (!initData) return;
    setLoading(true);
    try {
      const authRes = await loginWithTelegram(initData);
      const data = authRes.data;
      if (data?.token) applyToken(data.token);
      try {
        const profileRes = await getProfile();
        setUser(profileRes.data);
      } catch {
        if (data) setUser(data);
      }
      setIsAuthenticated(true);
    } catch (err) {
      console.error("Auth retry failed", err);
    } finally {
      setLoading(false);
    }
  };

  const value = useMemo(
    () => ({
      lang,
      setLang,
      user,
      setUser,
      token,
      isAuthenticated,
      loading,
      logout,
      saveProfile,
      retryAuth,
    }),
  // eslint-disable-next-line react-hooks/exhaustive-deps -- logout, retryAuth are stable
    [lang, user, token, isAuthenticated, loading]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return ctx;
}