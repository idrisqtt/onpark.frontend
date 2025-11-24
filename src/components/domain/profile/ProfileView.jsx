import Avatar from "../../ui/Avatar";
import Button from "../../ui/Button";
import Badge from "../../ui/Badge";

export default function ProfileView({
  L,
  lang,
  setLanguage,
  name,
  age,
  photo,
  gender,
  interests,
  interestInput,
  errors,
  savedMsg,
  isEditing,
  setIsEditing,
  onChangeName,
  onChangeAge,
  onChangeGender,
  onChangeInterestInput,
  onInterestKeyDown,
  addInterest,
  removeInterest,
  onPhotoChange,
  onSave,
  telegramUser,
}) {
  return (
    <div className="profile-page" style={{ padding: 16, position: "relative" }}>
      {/* Language switch (EN/RU/KZ) */}
      <div style={{ position: "absolute", left: 16, top: 16, display: "flex", gap: 6 }}>
        <button
          onClick={() => setLanguage("en")}
          style={{ padding: "6px 10px", borderRadius: 8, border: lang === "en" ? "2px solid #202124" : "1px solid #ddd", background: lang === "en" ? "#f1f3f4" : "#fff", fontSize: 12, cursor: "pointer" }}
        >EN</button>
        <button
          onClick={() => setLanguage("ru")}
          style={{ padding: "6px 10px", borderRadius: 8, border: lang === "ru" ? "2px solid #202124" : "1px solid #ddd", background: lang === "ru" ? "#f1f3f4" : "#fff", fontSize: 12, cursor: "pointer" }}
        >РУС</button>
        <button
          onClick={() => setLanguage("kk")}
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
              onChange={(e) => onChangeName(e.target.value)}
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
              onChange={(e) => onChangeAge(e.target.value)}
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
              <Button variant={gender === "male" ? "primary" : "outline"} size="sm" onClick={() => onChangeGender("male")}>{L.profile.male}</Button>
              <Button variant={gender === "female" ? "primary" : "outline"} size="sm" onClick={() => onChangeGender("female")}>{L.profile.female}</Button>
              <Button variant={gender === "anon" ? "primary" : "outline"} size="sm" onClick={() => onChangeGender("anon")}>{L.profile.anon}</Button>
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
            onChange={(e) => onChangeInterestInput(e.target.value)}
            onKeyDown={onInterestKeyDown}
            placeholder={L.profile.placeholderInterest}
            style={{ width: "100%", padding: 10, borderRadius: 8, border: "1px solid #ddd" }}
            onBlur={() => interestInput && addInterest(interestInput)}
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
