import React, { createContext, useContext, useEffect, useMemo, useReducer } from "react";
import { getLang as i18nGetLang, setLang as i18nSetLang } from "../../../lib/i18n";

const initialToken = (() => {
  try { return localStorage.getItem("onpark_auth_token"); } catch { return null; }
})();

const initialState = {
  lang: i18nGetLang(),
  profile: null, // { id, name, age, photo, gender, interests }
  auth: { userId: "me", isAuthenticated: Boolean(initialToken), token: initialToken },
};

function reducer(state, action) {
  switch (action.type) {
    case "set_lang":
      return { ...state, lang: action.lang };
    case "set_profile":
      return { ...state, profile: action.profile };
    case "set_auth":
      return { ...state, auth: { ...state.auth, ...action.auth } };
    default:
      return state;
  }
}

const StoreContext = createContext({ state: initialState, actions: {} });

export function StoreProvider({ children }) {
  const [state, dispatch] = useReducer(reducer, initialState);

  // Keep store.lang in sync with i18n changes fired elsewhere
  useEffect(() => {
    const onChange = () => dispatch({ type: "set_lang", lang: i18nGetLang() });
    window.addEventListener("i18n:change", onChange);
    window.addEventListener("storage", onChange);
    return () => {
      window.removeEventListener("i18n:change", onChange);
      window.removeEventListener("storage", onChange);
    };
  }, []);

  const actions = useMemo(() => ({
    setLang: (lang) => {
      const v = i18nSetLang(lang);
      dispatch({ type: "set_lang", lang: v });
    },
    setProfile: (profile) => dispatch({ type: "set_profile", profile }),
    setAuth: (auth) => dispatch({ type: "set_auth", auth }),
  }), []);

  const value = useMemo(() => ({ state, actions }), [state, actions]);
  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const ctx = useContext(StoreContext);
   if (!ctx) {
    throw new Error("useStore must be used within StoreProvider");
  }
  return ctx;
}
