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
import { getProfile } from "../api/profileApi";

function ProfilePage() {
  const { user, setUser, saveProfile } = useAuth();
  const [firstName, setFirstName] = useState(user?.firstName || "");
  const [lastName, setLastName] = useState(user?.lastName || "");
  const [bio, setBio] = useState(user?.bio || "");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  // Fetch profile when page mounts so navigating to Profile triggers backend call
  useEffect(() => {
    let cancelled = false;
    const fetchProfile = async () => {
      try {
        const res = await getProfile();
        if (!cancelled) setUser(res.data);
      } catch (err) {
        if (!cancelled) console.error("Failed to load profile", err);
      }
    };
    fetchProfile();
    return () => { cancelled = true; };
  }, [setUser]);

  // Sync local state when user changes
  useEffect(() => {
    setFirstName(user?.firstName || "");
    setLastName(user?.lastName || "");
    setBio(user?.bio || "");
  }, [user]);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setMessage("");

    try {
      await saveProfile({ firstName, lastName, bio });
      setMessage("Profile saved ✅");
    } catch (err) {
      console.error(err);
      setMessage("Error saving profile ❌");
    } finally {
      setSaving(false);
    }
  };

  if (!user) return <div>No profile loaded</div>;

  return (
    <div style={{ padding: 16 }}>
      <h2>Profile</h2>

      {user.username && (
        <p>
          <strong>Username:</strong> @{user.username}
        </p>
      )}

      <form onSubmit={handleSave} style={{ marginTop: 16 }}>
        <div>
          <label>First name</label>
          <br />
          <input
            value={firstName}
            onChange={(e) => setFirstName(e.target.value)}
          />
        </div>

        <div>
          <label>Last name</label>
          <br />
          <input
            value={lastName}
            onChange={(e) => setLastName(e.target.value)}
          />
        </div>

        <div>
          <label>Bio</label>
          <br />
          <textarea value={bio} onChange={(e) => setBio(e.target.value)} />
        </div>

        <button type="submit" disabled={saving} style={{ marginTop: 12 }}>
          {saving ? "Saving..." : "Save"}
        </button>
      </form>

      {message && <p style={{ marginTop: 8 }}>{message}</p>}
    </div>
  );
}

export default ProfilePage;
