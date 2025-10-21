import React from "react";

function Avatar({ src, alt, size = 28, title, onClick, shape = "circle" }) {
  const style = {
    width: size,
    height: size,
    borderRadius: shape === "circle" ? "50%" : 24,
    objectFit: "cover",
    border: "1px solid rgba(0,0,0,0.1)",
    cursor: onClick ? "pointer" : "default",
    display: "inline-block",
    background: "#f2f2f2",
  };
  if (src) {
    return <img src={src} alt={alt} title={title} onClick={onClick} style={style} />;
  }
  const initial = (alt || "?").trim().charAt(0).toUpperCase();
  return (
    <div title={title} onClick={onClick} style={{ ...style, display: "inline-flex", alignItems: "center", justifyContent: "center", color: "#555", fontSize: Math.max(12, size / 2.2) }}>
      {initial}
    </div>
  );
}

export default Avatar;

