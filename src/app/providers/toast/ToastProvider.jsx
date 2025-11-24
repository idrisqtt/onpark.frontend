import React, { createContext, useContext, useMemo, useRef, useState } from "react";

const ToastContext = createContext({ add: () => {}, remove: () => {}, update: () => {} });

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const timersRef = useRef(new Map());

  const add = ({ message, type = "info", duration = 5000 }) => {
    const id = Math.random().toString(36).slice(2);
    setToasts((t) => [...t, { id, message, type }]);
    if (duration > 0) {
      const timer = setTimeout(() => remove(id), duration);
      timersRef.current.set(id, timer);
    }
    return id;
  };

  const clearTimer = (id) => {
    const timer = timersRef.current.get(id);
    if (timer) {
      clearTimeout(timer);
      timersRef.current.delete(id);
    }
  };

  const remove = (id) => {
    clearTimer(id);
    setToasts((t) => t.filter((x) => x.id !== id));
  };

  const update = (id, patch) => setToasts((t) => t.map((x) => (x.id === id ? { ...x, ...patch } : x)));

  const value = useMemo(() => ({ add, remove, update }), []);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div style={{ position: "fixed", right: 12, top: 12, zIndex: 2000, display: "flex", flexDirection: "column", gap: 8 }}>
        {toasts.map((t) => (
          <div
            key={t.id}
            style={{
              maxWidth: 320,
              padding: "10px 12px",
              borderRadius: 10,
              color: t.type === "error" ? "#b91c1c" : t.type === "success" ? "#065f46" : "#111",
              background: "#fff",
              border: `1px solid ${t.type === "error" ? "#fecaca" : t.type === "success" ? "#bbf7d0" : "#e5e7eb"}`,
              boxShadow: "0 4px 16px rgba(0,0,0,0.15)",
            }}
            style={{
              maxWidth: 320,
              padding: "10px 12px",
              borderRadius: 10,
              color: t.type === "error" ? "#b91c1c" : t.type === "success" ? "#065f46" : "#111",
              background: "#fff",
              border: `1px solid ${t.type === "error" ? "#fecaca" : t.type === "success" ? "#bbf7d0" : "#e5e7eb"}`,
              boxShadow: "0 4px 16px rgba(0,0,0,0.15)",
              display: "flex",
              alignItems: "flex-start",
              gap: 8,
            }}
          >
            {t.message}
            <button
              onClick={() => remove(t.id)}
              aria-label="Dismiss notification"
              style={{
                marginLeft: "auto",
                border: "none",
                background: "transparent",
                color: "#6b7280",
                cursor: "pointer",
                fontSize: 14,
                lineHeight: 1,
                padding: 2,
              }}
            >
              ×
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  return useContext(ToastContext);
}
