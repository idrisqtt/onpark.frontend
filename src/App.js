// src/App.tsx
import React, { useEffect, useState, Suspense, lazy } from "react";
import { HashRouter as Router, Routes, Route, NavLink, Navigate } from "react-router-dom";
import "./App.css";

import { listConversations } from "./api/conversationApi";
import { ready as telegramReady } from "./services/telegram/init";
import { loadGoogleMaps } from "./services/map/loader";
import { ToastProvider } from "./app/providers/toast/ToastProvider";
import { AuthProvider, useAuth } from "./state/authProvider";

const MapPage = lazy(() => import("./pages/MapPage"));
const RequestsPage = lazy(() => import("./pages/RequestsPage"));
const ProfilePage = lazy(() => import("./pages/ProfilePage.jsx"));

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
  const { isAuthenticated, loading, retryAuth } = useAuth();
  const inTelegram = typeof window !== "undefined" && Boolean(window.Telegram?.WebApp?.initData);

  // Preload Google Maps when authenticated (Map tab loads faster)
  useEffect(() => {
    if (isAuthenticated) {
      loadGoogleMaps().catch(() => {});
    }
  }, [isAuthenticated]);

  // Hide bottom nav when focusing inputs (must be before any early return)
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

  // Show login/register screen when not authenticated
  if (!loading && !isAuthenticated) {
    return (
      <div className="app">
        <main className="content" style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: 24, textAlign: "center" }}>
          <h2 style={{ marginBottom: 8 }}>OnPark</h2>
          <p style={{ color: "#666", marginBottom: 24 }}>
            {inTelegram ? "Нажмите кнопку ниже, чтобы войти через Telegram." : "Откройте приложение в Telegram, чтобы войти."}
          </p>
          {inTelegram ? (
            <button
              type="button"
              onClick={retryAuth}
              style={{
                padding: "12px 24px",
                fontSize: 16,
                fontWeight: 600,
                color: "#fff",
                background: "#0088cc",
                border: "none",
                borderRadius: 12,
                cursor: "pointer",
              }}
            >
              Войти / Регистрация
            </button>
          ) : (
            <p style={{ fontSize: 14, color: "#888" }}>
              Запустите бота в Telegram и нажмите кнопку меню (или «Open App»).
            </p>
          )}
        </main>
      </div>
    );
  }

  return (
    <div className="app">
      <main className={`content${hideNav ? " nav-hidden" : ""}`}>
        <Suspense fallback={<div className="route-fallback" aria-hidden>Loading…</div>}>
          <Routes>
            <Route path="/" element={<Navigate to="/profile" replace />} />
            <Route path="/map" element={<MapPage />} />
            <Route path="/messages" element={<RequestsPage />} />
            <Route path="/profile" element={<ProfilePage />} />
          </Routes>
        </Suspense>
      </main>

      <nav className={`bottom-menu${hideNav ? " hidden" : ""}`}>
        <div className="grabber-container">
          <div className="grabber" />
        </div>
        <div className="tabs">
          <NavLink
            to="/map"
            className={({ isActive }) => isActive ? "active" : undefined}
            onMouseEnter={() => import("./pages/MapPage")}
            onFocus={() => import("./pages/MapPage")}
          >
            Map
          </NavLink>
          <MessagesTabLink />
          <NavLink to="/profile" className={({ isActive }) => isActive ? "active" : undefined}>Profile</NavLink>
        </div>
      </nav>
    </div>
  );
}

// Small helper to show unread count on the Messages tab
function MessagesTabLink() {
  const [count, setCount] = React.useState(0);
  React.useEffect(() => {
    const readCount = async () => {
      try {
        const convs = await listConversations();
        const sum = (convs || []).reduce((acc, c) => acc + (c.unread || 0), 0);
        setCount(sum);
      } catch {
        setCount(0);
      }
    };
    readCount();
    const id = setInterval(readCount, 20000);
    const onRefresh = () => readCount();
    window.addEventListener("onpark:refresh-messages", onRefresh);
    return () => {
      clearInterval(id);
      window.removeEventListener("onpark:refresh-messages", onRefresh);
    };
  }, []);

  return (
    <NavLink to="/messages" className={({ isActive }) => isActive ? "active" : undefined}>
      Messages{count > 0 ? ` (${count})` : ""}
    </NavLink>
  );
}
