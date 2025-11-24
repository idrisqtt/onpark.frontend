import React from "react";

function Modal({ open, title, onClose, children, footer }) {
  if (!open) return null;
  return (
    <div style={{ position: "fixed", inset: 0, zIndex: 1000 }}>
      <div
        onClick={onClose}
        style={{ position: "absolute", inset: 0, background: "rgba(0,0,0,0.3)" }}
      />
      <div
        role="dialog"
        aria-modal
        aria-label={title}
        style={{
          position: "absolute",
          left: "50%",
          top: "50%",
          transform: "translate(-50%, -50%)",
          width: "min(92%, 380px)",
          background: "white",
          border: "1px solid rgba(0,0,0,0.12)",
          borderRadius: 12,
          boxShadow: "0 8px 24px rgba(0,0,0,0.2)",
          padding: 12,
        }}
      >
        {title ? <div style={{ marginBottom: 8, fontWeight: 600 }}>{title}</div> : null}
        <div>{children}</div>
        {footer ? (
          <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 10 }}>
            {footer}
          </div>
        ) : null}
      </div>
    </div>
  );
}

export default Modal;

