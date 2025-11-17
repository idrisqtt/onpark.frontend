import { useEffect, useRef, useState } from "react";
import WebApp from "@twa-dev/sdk";
import { getLang, getStrings, setLang as i18nSetLang } from "../i18n";
import Avatar from "../components/Avatar";
import Button from "../components/Button";
import Badge from "../components/Badge";
import api from "../api/client";
import { useToast } from "../components/ToastProvider";
import { useStore } from "../state/Store";

const USE_API = process.env.REACT_APP_USE_API === "1";

function ProfilePage() {
  const [name, setName] = useState("");
  const [age, setAge] = useState("");
  const [photo, setPhoto] = useState(""); // Data URL
  const [gender, setGender] = useState("anon"); // male | female | anon
  const [interests, setInterests] = useState([]);
  const [interestInput, setInterestInput] = useState("");
  const [errors, setErrors] = useState({});
  const [savedMsg, setSavedMsg] = useState("");
  const [isEditing, setIsEditing] = useState(false);
  const [telegramUser, setTelegramUser] = useState(null);
  const [lang, setLang] = useState(() => getLang());
  const [L, setL] = useState(() => getStrings(lang));
  const toast = useToast();
  const store = useStore();
  const prefilledFromTelegram = useRef(false);
  useEffect(() => {
    const onChange = () => {
      const current = getLang();
      setLang(current);
      setL(getStrings(current));
    };
    window.addEventListener("storage", onChange);
    window.addEventListener("i18n:change", onChange);
    return () => {
      window.removeEventListener("storage", onChange);
      window.removeEventListener("i18n:change", onChange);
    };
  }, []);

  // Load profile (API or localStorage)
  useEffect(() => {
    let alive = true;
    (async () => {
      if (USE_API) {
        try {
          const tid = toast.add({ message: "Loading profile…" , duration: 1200 });
          const p = await api.getProfile();
          if (!alive || !p) return;
          setName(p.name || "");
          setAge(p.age || "");
          setPhoto(p.photo || "");
          setGender(p.gender || "anon");
          setInterests(Array.isArray(p.interests) ? p.interests : []);
          store.actions.setProfile(p);
          return;
        } catch {
          toast.add({ message: "Failed to load profile", type: "error" });
        }
      }
      // Fallback local
      try {
        const raw = localStorage.getItem("profile");
        if (raw) {
          const p = JSON.parse(raw);
          setName(p.name || "");
          setAge(p.age || "");
          setPhoto(p.photo || "");
          setGender(p.gender || "anon");
          setInterests(Array.isArray(p.interests) ? p.interests : []);
          store.actions.setProfile(p);
        }
      } catch {}
    })();
    return () => { alive = false; };
  }, []);

  // Prefill from Telegram Mini App user (if available)
  useEffect(() => {
    if (prefilledFromTelegram.current) return;
    try {
      const u = WebApp?.initDataUnsafe?.user;
      if (!u) return;
      const mapped = {
        id: String(u.id ?? ""),
        firstName: u.first_name || "",
        lastName: u.last_name || "",
        username: u.username || "",
        photoUrl: u.photo_url || "",
        languageCode: u.language_code || "",
      };
      setTelegramUser(mapped);
      setName((prev) => prev || [mapped.firstName, mapped.lastName].filter(Boolean).join(" ") || mapped.username || "");
      setPhoto((prev) => prev || mapped.photoUrl);
      prefilledFromTelegram.current = true;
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

  const onSave = async () => {
    const e = validate();
    setErrors(e);
    if (Object.keys(e).length > 0) return;
    const payload = { name: name.trim(), age: String(age).trim(), photo, interests, gender };
    if (USE_API) {
      try {
        const tid = toast.add({ message: "Saving…", duration: 0 });
        const updated = await api.updateProfile({ id: "me", ...payload });
        if (updated) store.actions.setProfile(updated);
        toast.remove(tid);
        toast.add({ message: L.profile.saved, type: "success" });
      } catch {
        toast.add({ message: "Failed to save", type: "error" });
      }
    } else {
      try { localStorage.setItem("profile", JSON.stringify(payload)); store.actions.setProfile({ id: "me", ...payload }); } catch {}
    }
    setSavedMsg(L.profile.saved);
    setTimeout(() => setSavedMsg(""), 1500);
    setIsEditing(false);
  };

  return (
    <div className="profile-page" style={{ padding: 16, position: "relative" }}>
      {/* Language switch (EN/RU/KZ) */}
      <div style={{ position: "absolute", left: 16, top: 16, display: "flex", gap: 6 }}>
        <button
          onClick={() => { setLang(i18nSetLang("en")); setL(getStrings("en")); }}
          style={{ padding: "6px 10px", borderRadius: 8, border: lang === "en" ? "2px solid #202124" : "1px solid #ddd", background: lang === "en" ? "#f1f3f4" : "#fff", fontSize: 12, cursor: "pointer" }}
        >EN</button>
        <button
          onClick={() => { setLang(i18nSetLang("ru")); setL(getStrings("ru")); }}
          style={{ padding: "6px 10px", borderRadius: 8, border: lang === "ru" ? "2px solid #202124" : "1px solid #ddd", background: lang === "ru" ? "#f1f3f4" : "#fff", fontSize: 12, cursor: "pointer" }}
        >РУС</button>
        <button
          onClick={() => { setLang(i18nSetLang("kk")); setL(getStrings("kk")); }}
          style={{ padding: "6px 10px", borderRadius: 8, border: lang === "kk" ? "2px solid #202124" : "1px solid #ddd", background: lang === "kk" ? "#f1f3f4" : "#fff", fontSize: 12, cursor: "pointer" }}
        >ҚАЗ</button>
      </div>
      {telegramUser && (
        <div style={{ marginTop: 56, marginBottom: 12, padding: 12, borderRadius: 12, border: "1px solid #e5e7eb", background: "#f9fafb" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <Avatar src={telegramUser.photoUrl || photo || undefined} alt={L.profile.avatarAlt} size={60} shape="rounded" />
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontWeight: 600, fontSize: 14 }}>{telegramUser.firstName || telegramUser.username || L.profile.telegramAccount}</div>
              <div style={{ color: "#666", fontSize: 12, overflow: "hidden", textOverflow: "ellipsis" }}>
                {telegramUser.username ? `@${telegramUser.username}` : `${L.profile.telegramId}: ${telegramUser.id}`}
              </div>
            </div>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: 8, marginTop: 10, fontSize: 12 }}>
            <div><strong>{L.profile.telegramId}:</strong> <span style={{ color: "#374151" }}>{telegramUser.id || "—"}</span></div>
            <div><strong>{L.profile.firstName}:</strong> <span style={{ color: "#374151" }}>{telegramUser.firstName || "—"}</span></div>
            <div><strong>{L.profile.lastName}:</strong> <span style={{ color: "#374151" }}>{telegramUser.lastName || "—"}</span></div>
            <div><strong>{L.profile.username}:</strong> <span style={{ color: "#374151" }}>{telegramUser.username ? `@${telegramUser.username}` : "—"}</span></div>
            <div><strong>{L.profile.languageCode}:</strong> <span style={{ color: "#374151" }}>{telegramUser.languageCode || "—"}</span></div>
          </div>
        </div>
      )}
      {/* Avatar centered */}
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
        <Avatar src={photo || undefined} alt={L.profile.avatarAlt} size={120} shape="rounded" />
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
            }}>{L.profile.changePhoto}</span>
          </label>
        )}
      </div>

      {/* Name and Age below avatar, full width */}
      <div style={{ marginTop: 16 }}>
        <div className="field" style={{ marginBottom: 12 }}>
          <label style={{ display: "block", fontSize: 12, color: "#666", marginBottom: 6 }}>{L.profile.name}</label>
          {isEditing ? (
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={L.profile.placeholderName}
              style={{ width: "100%", padding: 12, borderRadius: 12, border: "1px solid #ddd" }}
            />
          ) : (
            <div style={{ width: "100%", padding: 12, borderRadius: 12, border: "1px solid #ddd", textAlign: "left" }}>
              {name || "—"}
            </div>
          )}
          {errors.name && (
            <div style={{ color: "#d00", fontSize: 12, marginTop: 6 }}>{L.profile.errName}</div>
          )}
        </div>

        <div className="field" style={{ marginBottom: 12 }}>
          <label style={{ display: "block", fontSize: 12, color: "#666", marginBottom: 6 }}>{L.profile.age}</label>
          {isEditing ? (
            <input
              type="number"
              min="0"
              value={age}
              onChange={(e) => setAge(e.target.value)}
              placeholder={L.profile.placeholderAge}
              style={{ width: "100%", padding: 12, borderRadius: 12, border: "1px solid #ddd" }}
            />
          ) : (
            <div style={{ width: "100%", padding: 12, borderRadius: 12, border: "1px solid #ddd", textAlign: "left" }}>
              {age || "—"}
            </div>
          )}
          {errors.age && (
            <div style={{ color: "#d00", fontSize: 12, marginTop: 6 }}>{L.profile.errAge}</div>
          )}
        </div>

        <div className="field" style={{ marginBottom: 12 }}>
          <label style={{ display: "block", fontSize: 12, color: "#666", marginBottom: 6 }}>{L.profile.gender}</label>
          {isEditing ? (
            <div style={{ display: "flex", gap: 8 }}>
              <Button variant={gender === "male" ? "primary" : "outline"} size="sm" onClick={() => setGender("male")}>{L.profile.male}</Button>
              <Button variant={gender === "female" ? "primary" : "outline"} size="sm" onClick={() => setGender("female")}>{L.profile.female}</Button>
              <Button variant={gender === "anon" ? "primary" : "outline"} size="sm" onClick={() => setGender("anon")}>{L.profile.anon}</Button>
            </div>
          ) : (
            <div>
              <Badge>{gender === "male" ? L.profile.male : gender === "female" ? L.profile.female : L.profile.anon}</Badge>
            </div>
          )}
        </div>
      </div>

      <div className="field" style={{ marginTop: 20 }}>
        <label style={{ display: "block", fontSize: 12, color: "#666", marginBottom: 6 }}>{L.profile.interests}</label>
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
                <button onClick={() => removeInterest(v)} title={L.profile.remove} style={{ border: 0, background: "transparent", cursor: "pointer", color: "#888" }}>×</button>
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
            placeholder={L.profile.placeholderInterest}
            style={{ width: "100%", padding: 10, borderRadius: 8, border: "1px solid #ddd" }}
          />
        )}
        {errors.interests && (
          <div style={{ color: "#d00", fontSize: 12, marginTop: 6 }}>{L.profile.errInterests}</div>
        )}
      </div>

      {isEditing ? (
        <div style={{ display: "flex", alignItems: "center", gap: 12, marginTop: 20 }}>
          <Button variant="primary" onClick={onSave}>{L.profile.save}</Button>
          {savedMsg && <span style={{ color: "#16a34a", fontSize: 14 }}>{L.profile.saved}</span>}
        </div>
      ) : null}

      {/* Edit toggle button (pen icon) */}
      <button
        aria-label={isEditing ? L.profile.stopEdit : L.profile.edit}
        title={isEditing ? L.profile.stopEdit : L.profile.edit}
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
