// src/App.tsx
import React, { useEffect, useState } from "react";
import { BrowserRouter as Router, Routes, Route, NavLink, Navigate } from "react-router-dom";
import "./App.css";

import MapPage from "./pages/MapPage";
import RequestsPage from "./pages/RequestsPage";
import ProfilePage from "./pages/ProfilePage.jsx";
import api from "./services/api/client";
import { ready as telegramReady, getInitData } from "./services/telegram/init";
import { ToastProvider } from "./app/providers/toast/ToastProvider";
import { AuthProvider } from "./state/authProvider";
import { useStore } from "./app/providers/store/StoreProvider";

const USE_API = process.env.REACT_APP_USE_API === "1";
const ENV_USE_API = process.env.REACT_APP_USE_API || "(unset)";
const ENV_API_BASE = process.env.REACT_APP_API_BASE || "(unset)";

function App() {
  useEffect(() => {
    telegramReady();
  }, []);

  return (
    <AuthProvider>
      <ToastProvider>
        <Router>
          <AppChrome />
        </Router>
      </ToastProvider>
    </AuthProvider>
  );
}

export default App;

function AppChrome() {
  const [hideNav, setHideNav] = useState(false);

  // Hide bottom nav when focusing inputs (helps on mobile keyboards)
  useEffect(() => {
    const shouldHide = (el) => {
      if (!el) return false;
      const tag = el.tagName;
      return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || el.isContentEditable;
    };

    const onFocusIn = (e) => {
      if (shouldHide(e.target)) setHideNav(true);
    };
    const onFocusOut = (e) => {
      if (shouldHide(e.target)) setHideNav(false);
    };

    window.addEventListener("focusin", onFocusIn);
    window.addEventListener("focusout", onFocusOut);
    return () => {
      window.removeEventListener("focusin", onFocusIn);
      window.removeEventListener("focusout", onFocusOut);
    };
  }, []);

  // const { state, actions } = useStore();

  // useEffect(() => {
  //   if (!USE_API) return;
  //   const initData = getInitData() || "";
  //   if (!initData) return;
  //   let cancelled = false;
  //   (async () => {
  //     try {
  //       const res = await api.authorizeTelegram(initData);
  //       if (cancelled || !res) return;
  //       const token = res.token || api.getAuthToken();
  //       if (token) api.setAuthToken(token);
  //       actions.setAuth({ userId: res.userId || res.id || state.auth.userId, isAuthenticated: Boolean(token), token: token || null });
  //     } catch (err) {
  //       console.error("Telegram auth failed", err);
  //     }
  //   })();
  //   return () => { cancelled = true; };
  // }, [actions, state.auth.userId]);

  return (
    <div className="app">
      {/* <header className="header">Hello X 👋 (REACT_APP_USE_API={ENV_USE_API}, REACT_APP_API_BASE={ENV_API_BASE})</header> */}
      <main className={`content${hideNav ? " nav-hidden" : ""}`}>
        <Routes>
          <Route path="/" element={<Navigate to="/profile" replace />} />
          <Route path="/map" element={<MapPage />} />
          <Route path="/messages" element={<RequestsPage />} />
          <Route path="/profile" element={<ProfilePage />} />
        </Routes>
      </main>

      <nav className={`bottom-menu${hideNav ? " hidden" : ""}`}>
        <div className="grabber-container">
          <div className="grabber" />
        </div>
        <div className="tabs">
          <NavLink to="/map" className={({ isActive }) => isActive ? "active" : undefined}>Map</NavLink>
          <MessagesTabLink />
          <NavLink to="/profile" className={({ isActive }) => isActive ? "active" : undefined}>Profile</NavLink>
        </div>
      </nav>
    </div>
  );
}

// Small helper to show unread count from localStorage on the Messages tab
function MessagesTabLink() {
  const [count, setCount] = React.useState(0);
  React.useEffect(() => {
    const readCount = async () => {
      if (USE_API) {
        try {
          const convs = await api.listConversations();
          const sum = (convs || []).reduce((acc, c) => acc + (c.unread || 0), 0);
          setCount(sum);
          return;
        } catch {}
      }
      try {
        const raw = localStorage.getItem("onpark_messages");
        if (!raw) return setCount(0);
        const data = JSON.parse(raw);
        const sum = (data.conversations || []).reduce((acc, c) => acc + (c.unread || 0), 0);
        setCount(sum);
      } catch {
        setCount(0);
      }
    };
    readCount();
    const id = setInterval(readCount, 20000);
    const onStorage = (e) => { if (e.key === "onpark_messages") readCount(); };
    window.addEventListener("storage", onStorage);
    return () => { clearInterval(id); window.removeEventListener("storage", onStorage); };
  }, []);

  return (
    <NavLink to="/messages" className={({ isActive }) => isActive ? "active" : undefined}>
      Messages{count > 0 ? ` (${count})` : ""}
    </NavLink>
  );
}
