import { useEffect, useState } from "react";

function ProfilePage() {
  const [name, setName] = useState("");
  const [age, setAge] = useState("");
  const [photo, setPhoto] = useState(""); // Data URL
  const [interests, setInterests] = useState([]);
  const [interestInput, setInterestInput] = useState("");
  const [errors, setErrors] = useState({});
  const [savedMsg, setSavedMsg] = useState("");
  const [isEditing, setIsEditing] = useState(false);

  // Load from localStorage
  useEffect(() => {
    try {
      const raw = localStorage.getItem("profile");
      if (raw) {
        const p = JSON.parse(raw);
        setName(p.name || "");
        setAge(p.age || "");
        setPhoto(p.photo || "");
        setInterests(Array.isArray(p.interests) ? p.interests : []);
      }
    } catch {}
  }, []);

  // Validation helpers
  const validate = () => {
    const e = {};
    if (!name.trim()) e.name = "Name is required";
    const ageNum = Number(age);
    if (!age || Number.isNaN(ageNum) || ageNum < 16 || ageNum > 120) {
      e.age = "Age must be between 16 and 120";
    }
    if (!interests || interests.length === 0) {
      e.interests = "Add at least one interest";
    }
    return e;
  };

  const onPhotoChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setPhoto(String(reader.result || ""));
    reader.readAsDataURL(file);
  };

  const addInterest = (value) => {
    const v = value.trim();
    if (!v) return;
    if (interests.includes(v)) return;
    setInterests((prev) => [...prev, v]);
  };

  const onInterestKeyDown = (e) => {
    if (e.key === "Enter" || e.key === ",") {
      e.preventDefault();
      addInterest(interestInput);
      setInterestInput("");
    }
  };

  const removeInterest = (v) => {
    setInterests((prev) => prev.filter((x) => x !== v));
  };

  const onSave = () => {
    const e = validate();
    setErrors(e);
    if (Object.keys(e).length > 0) return;
    const payload = { name: name.trim(), age: String(age).trim(), photo, interests };
    try {
      localStorage.setItem("profile", JSON.stringify(payload));
      setSavedMsg("Saved");
      setTimeout(() => setSavedMsg(""), 1500);
      setIsEditing(false);
    } catch {
      // ignore
    }
  };

  return (
    <div className="profile-page" style={{ padding: 16, position: "relative" }}>
      {/* Avatar centered */}
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
        <img
          src={photo || undefined}
          alt="avatar"
          className="avatar"
          style={{
            width: 120,
            height: 120,
            borderRadius: 24,
            objectFit: "cover",
            background: "#f2f2f2",
            display: "block",
            boxShadow: "0 1px 0 rgba(0,0,0,0.2)",
          }}
        />
        {isEditing && (
          <label className="change-photo" style={{ display: "block", marginTop: 8 }}>
            <input type="file" accept="image/*" onChange={onPhotoChange} style={{ display: "none" }} />
            <span style={{
              padding: "6px 10px",
              borderRadius: 8,
              border: "1px solid #ddd",
              cursor: "pointer",
              fontSize: 12,
              background: "#fff",
            }}>Change Photo</span>
          </label>
        )}
      </div>

      {/* Name and Age below avatar, full width */}
      <div style={{ marginTop: 16 }}>
        <div className="field" style={{ marginBottom: 12 }}>
          <label style={{ display: "block", fontSize: 12, color: "#666", marginBottom: 6 }}>Name</label>
          {isEditing ? (
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Your name"
              style={{ width: "100%", padding: 12, borderRadius: 12, border: "1px solid #ddd" }}
            />
          ) : (
            <div style={{ width: "100%", padding: 12, borderRadius: 12, border: "1px solid #ddd", textAlign: "left" }}>
              {name || "—"}
            </div>
          )}
          {errors.name && (
            <div style={{ color: "#d00", fontSize: 12, marginTop: 6 }}>{errors.name}</div>
          )}
        </div>

        <div className="field" style={{ marginBottom: 12 }}>
          <label style={{ display: "block", fontSize: 12, color: "#666", marginBottom: 6 }}>Age</label>
          {isEditing ? (
            <input
              type="number"
              min="0"
              value={age}
              onChange={(e) => setAge(e.target.value)}
              placeholder="Your age"
              style={{ width: "100%", padding: 12, borderRadius: 12, border: "1px solid #ddd" }}
            />
          ) : (
            <div style={{ width: "100%", padding: 12, borderRadius: 12, border: "1px solid #ddd", textAlign: "left" }}>
              {age || "—"}
            </div>
          )}
          {errors.age && (
            <div style={{ color: "#d00", fontSize: 12, marginTop: 6 }}>{errors.age}</div>
          )}
        </div>
      </div>

      <div className="field" style={{ marginTop: 20 }}>
        <label style={{ display: "block", fontSize: 12, color: "#666", marginBottom: 6 }}>Interests</label>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 8 }}>
          {interests.map((v) => (
            <span key={v} style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              padding: "6px 10px",
              borderRadius: 999,
              background: "#f3f4f6",
              border: "1px solid #e5e7eb",
              fontSize: 12,
            }}>
              {v}
              {isEditing && (
                <button onClick={() => removeInterest(v)} style={{ border: 0, background: "transparent", cursor: "pointer", color: "#888" }}>×</button>
              )}
            </span>
          ))}
        </div>
        {isEditing && (
          <input
            type="text"
            value={interestInput}
            onChange={(e) => setInterestInput(e.target.value)}
            onKeyDown={onInterestKeyDown}
            placeholder="Type an interest and press Enter"
            style={{ width: "100%", padding: 10, borderRadius: 8, border: "1px solid #ddd" }}
          />
        )}
        {errors.interests && (
          <div style={{ color: "#d00", fontSize: 12, marginTop: 6 }}>{errors.interests}</div>
        )}
      </div>

      {isEditing ? (
        <div style={{ display: "flex", alignItems: "center", gap: 12, marginTop: 20 }}>
          <button
            onClick={onSave}
            style={{
              padding: "10px 14px",
              borderRadius: 8,
              border: "1px solid #0ea5e9",
              background: "#0ea5e9",
              color: "#fff",
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            Save
          </button>
          {savedMsg && <span style={{ color: "#16a34a", fontSize: 14 }}>{savedMsg}</span>}
        </div>
      ) : null}

      {/* Edit toggle button (pen icon) */}
      <button
        aria-label={isEditing ? "Stop editing" : "Edit profile"}
        onClick={() => setIsEditing((v) => !v)}
        style={{
          position: "absolute",
          right: 16,
          top: 16,
          border: "1px solid #ddd",
          background: "#fff",
          borderRadius: 8,
          padding: 8,
          cursor: "pointer",
        }}
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25z" fill="#444"/>
          <path d="M20.71 7.04a1.003 1.003 0 000-1.42l-2.34-2.34a1.003 1.003 0 00-1.42 0l-1.83 1.83 3.75 3.75 1.84-1.82z" fill="#444"/>
        </svg>
      </button>
    </div>
  );
}

export default ProfilePage;
