// import ProfileView from "../components/domain/profile/ProfileView";
// import { useProfile } from "../features/profile/hooks/useProfile";

// function ProfilePage() {
//   const {
//     name, setName,
//     age, setAge,
//     photo, setPhoto,
//     gender, setGender,
//     interests, interestInput, setInterestInput,
//     errors, savedMsg,
//     isEditing, setIsEditing,
//     L, lang, setLanguage,
//     telegramUser,
//     onPhotoChange,
//     onInterestKeyDown,
//     addInterest,
//     removeInterest,
//     onSave,
//   } = useProfile();

//   return (
//     <ProfileView
//       L={L}
//       lang={lang}
//       setLanguage={setLanguage}
//       name={name}
//       age={age}
//       photo={photo}
//       gender={gender}
//       interests={interests}
//       interestInput={interestInput}
//       errors={errors}
//       savedMsg={savedMsg}
//       isEditing={isEditing}
//       setIsEditing={setIsEditing}
//       onChangeName={setName}
//       onChangeAge={setAge}
//       onChangeGender={setGender}
//       onChangeInterestInput={setInterestInput}
//       onInterestKeyDown={onInterestKeyDown}
//       addInterest={addInterest}
//       removeInterest={removeInterest}
//       onPhotoChange={onPhotoChange}
//       onSave={onSave}
//       telegramUser={telegramUser}
//     />
//   );
// }

// export default ProfilePage;



import React, { useState, useEffect } from "react";
import { useAuth } from "../state/authProvider";
import { useLocation, useNavigate } from "react-router-dom";
import { getProfile, getProfileById } from "../api/profileApi";

function ProfilePage() {
  const { user, setUser, saveProfile } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const params = new URLSearchParams(location.search);
  const targetUserId = params.get("user");
  const from = params.get("from");
  const viewingOther = Boolean(targetUserId);
  const [name, setName] = useState(user?.Name || user?.name || "");
  const [firstName, setFirstName] = useState(user?.FirstName || user?.firstName || "");
  const [lastName, setLastName] = useState(user?.LastName || user?.lastName || "");
  const [age, setAge] = useState(user?.Age || user?.age || "");
  const [gender, setGender] = useState(user?.Gender || user?.gender || "anon");
  const [interestInput, setInterestInput] = useState("");
  const [interests, setInterests] = useState(user?.Interests || user?.interests || []);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [otherProfile, setOtherProfile] = useState(null);

  useEffect(() => {
    const meta = document.querySelector('meta[name="viewport"]');
    if (!meta) return;
    const previous = meta.getAttribute("content");
    meta.setAttribute("content", "width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no");
    return () => {
      if (previous) meta.setAttribute("content", previous);
    };
  }, []);

  // Fetch profile when page mounts so navigating to Profile triggers backend call
  useEffect(() => {
    let cancelled = false;
    const fetchProfile = async () => {
      try {
        if (viewingOther && targetUserId) {
          const res = await getProfileById(targetUserId);
          if (!cancelled) setOtherProfile(res.data);
          return;
        }
        const res = await getProfile();
        if (!cancelled) setUser(res.data);
      } catch (err) {
        if (!cancelled) console.error("Failed to load profile", err);
      }
    };
    fetchProfile();
    return () => { cancelled = true; };
  }, [setUser, viewingOther, targetUserId]);

  // Sync local state when user changes
  const activeProfile = viewingOther ? otherProfile : user;

  useEffect(() => {
    const src = activeProfile || {};
    setName(src?.Name || src?.name || "");
    setFirstName(src?.FirstName || src?.firstName || "");
    setLastName(src?.LastName || src?.lastName || "");
    setAge(src?.Age || src?.age || "");
    setGender(src?.Gender || src?.gender || "anon");
    setInterests(src?.Interests || src?.interests || []);
  }, [activeProfile]);

  const addInterest = () => {
    const val = interestInput.trim();
    if (!val) return;
    if (interests.includes(val)) {
      setInterestInput("");
      return;
    }
    setInterests([...interests, val]);
    setInterestInput("");
  };

  const removeInterest = (value) => {
    setInterests(interests.filter((i) => i !== value));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (viewingOther) return; // read-only for other profiles
    setSaving(true);
    setMessage("");

    try {
      await saveProfile({
        name,
        firstName,
        lastName,
        age,
        gender,
        interests,
      });
      setMessage("Profile saved ✅");
    } catch (err) {
      console.error(err);
      setMessage("Error saving profile ❌");
    } finally {
      setSaving(false);
    }
  };

  if (!activeProfile) return <div>No profile loaded</div>;

  const readOnly = viewingOther;
  const photoUrl = activeProfile?.photoUrl || activeProfile?.photo || "";

  return (
    <div style={{ padding: 16 }}>
      {photoUrl && (
        <div style={{ display: "flex", justifyContent: "center", marginBottom: 12 }}>
          <img
            src={photoUrl}
            alt={activeProfile?.name || "Profile photo"}
            style={{
              width: 120,
              height: 120,
              borderRadius: "50%",
              objectFit: "cover",
              border: "2px solid #e5e7eb",
              boxShadow: "0 4px 12px rgba(0,0,0,0.08)",
            }}
          />
        </div>
      )}
      <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
        {/* TODO: why there is a condition from == messages */}
        {from === "messages" && (
          <button type="button" onClick={() => navigate(-1)} style={{ padding: "6px 10px", borderRadius: 8, border: "1px solid #ddd", background: "#f8f9fa" }}>
            ← Back
          </button>
        )}
        <h2 style={{ margin: 0 }}>Profile</h2>
      </div>

      <form onSubmit={handleSave} style={{ marginTop: 16 }}>
        <div>
          <label>Name</label>
          <br />
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            readOnly={readOnly}
          />
        </div>

        {/* <div>
          <label>First name</label>
          <br />
          <input
            value={firstName}
            onChange={(e) => setFirstName(e.target.value)}
            readOnly={readOnly}
          />
        </div> */}

        {/* <div>
          <label>Last name</label>
          <br />
          <input
            value={lastName}
            onChange={(e) => setLastName(e.target.value)}
            readOnly={readOnly}
          />
        </div> */}

        <div>
          <label>Age</label>
          <br />
          <input
            value={age}
            onChange={(e) => setAge(e.target.value)}
            readOnly={readOnly}
          />
        </div>

        <div>
          <label>Gender</label>
          <br />
          <select value={gender} onChange={(e) => setGender(e.target.value)} disabled={readOnly}>
            <option value="male">Male</option>
            <option value="female">Female</option>
            <option value="anon">Anon</option>
          </select>
        </div>

        <div>
          <label>Interests</label>
          <br />
          <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
            <input
              value={interestInput}
              onChange={(e) => setInterestInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  addInterest();
                }
              }}
              placeholder="Add interest"
              readOnly={readOnly}
            />
            {!readOnly && <button type="button" onClick={addInterest}>Add</button>}
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 8 }}>
            {interests.map((i) => (
              <span key={i} style={{ border: "1px solid #ccc", padding: "4px 8px", borderRadius: 12 }}>
                {i}
                {!readOnly && (
                  <button
                    type="button"
                    onClick={() => removeInterest(i)}
                    style={{ marginLeft: 6 }}
                  >
                    ×
                  </button>
                )}
              </span>
            ))}
            {interests.length === 0 && <span style={{ color: "#777" }}>No interests yet</span>}
          </div>
        </div>

        {!readOnly && (
          <button type="submit" disabled={saving} style={{ marginTop: 12 }}>
            {saving ? "Saving..." : "Save"}
          </button>
        )}
      </form>

      {message && <p style={{ marginTop: 8 }}>{message}</p>}
    </div>
  );
}

export default ProfilePage;
