import React from "react";

function Badge({ children, variant = "default" }) {
  const base = {
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    padding: "2px 6px",
    borderRadius: 999,
    fontSize: 10,
    lineHeight: 1,
    fontWeight: 600,
    border: "1px solid #e5e7eb",
    background: "#f3f4f6",
    color: "#111827",
  };
  if (variant === "count") {
    base.background = "#1f2937";
    base.border = "1px solid #1f2937";
    base.color = "#fff";
  } else if (variant === "new") {
    base.background = "#2563eb";
    base.border = "1px solid #2563eb";
    base.color = "#fff";
  }
  return <span style={base}>{children}</span>;
}

export default Badge;

