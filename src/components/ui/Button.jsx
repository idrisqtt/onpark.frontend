import React from "react";

function Button({
  children,
  onClick,
  disabled,
  title,
  style,
  variant = "default", // default | primary | outline | ghost
  size = "md", // sm | md
}) {
  const base = {
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    cursor: disabled ? "not-allowed" : "pointer",
    borderRadius: 8,
    fontSize: size === "sm" ? 12 : 14,
    padding: size === "sm" ? "6px 10px" : "10px 14px",
    border: "1px solid #ddd",
    background: "#fff",
    color: "#111",
    opacity: disabled ? 0.6 : 1,
  };
  if (variant === "primary") {
    base.border = "1px solid #1a73e8";
    base.background = "#1a73e8";
    base.color = "#fff";
  } else if (variant === "outline") {
    base.border = "1px solid rgba(0,0,0,0.15)";
    base.background = "#fff";
  } else if (variant === "ghost") {
    base.border = "1px solid transparent";
    base.background = "transparent";
  }

  return (
    <button title={title} onClick={disabled ? undefined : onClick} disabled={disabled} style={{ ...base, ...(style || {}) }}>
      {children}
    </button>
  );
}

export default Button;

