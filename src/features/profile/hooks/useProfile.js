import { useEffect, useRef, useState } from "react";
import WebApp from "@twa-dev/sdk";
import { getLang, getStrings, setLang as i18nSetLang } from "../../../lib/i18n";
import api from "../../../services/api/client";
import { useToast } from "../../../app/providers/toast/ToastProvider";
import { useStore } from "../../../app/providers/store/StoreProvider";
import { readProfileStorage, writeProfileStorage } from "../../../services/storage/profile";
import { readTelegramUser } from "../../../services/telegram/init";

const USE_API = process.env.REACT_APP_USE_API === "1";

export function useProfile() {
  const [name, setName] = useState("");
  const [age, setAge] = useState("");
  const [photo, setPhoto] = useState(""); // Data URL
  const [gender, setGender] = useState("anon"); // male | female | anon
  const [interests, setInterests] = useState([]);
  const [interestInput, setInterestInput] = useState("");
  const [errors, setErrors] = useState({});
  const [savedMsg, setSavedMsg] = useState("");
  const [isEditing, setIsEditing] = useState(false);
  const [lang, setLang] = useState(() => getLang());
  const [L, setL] = useState(() => getStrings(lang));
  const [telegramUser, setTelegramUser] = useState(null);
  const toast = useToast();
  const store = useStore();
  const prefilledFromTelegram = useRef(false);

  // Language sync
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
          const tid = toast.add({ message: "Loading profile…", duration: 1200 });
          const p = await api.getProfile();
          if (!alive || !p) return;
          setName(p.name || "");
          setAge(p.age || "");
          setPhoto(p.photo || "");
          setGender(p.gender || "anon");
          setInterests(Array.isArray(p.interests) ? p.interests : []);
          store.actions.setProfile(p);
          toast.remove(tid);
          return;
        } catch {
          toast.add({ message: "Failed to load profile", type: "error" });
        }
      }
      const p = readProfileStorage();
      if (p) {
        setName(p.name || "");
        setAge(p.age || "");
        setPhoto(p.photo || "");
        setGender(p.gender || "anon");
        setInterests(Array.isArray(p.interests) ? p.interests : []);
        store.actions.setProfile(p);
      }
    })();
    return () => { alive = false; };
  }, [store.actions, toast]);

  // Prefill from Telegram Mini App user (if available)
  useEffect(() => {
    if (prefilledFromTelegram.current) return;
    try {
      const u = readTelegramUser() || WebApp?.initDataUnsafe?.user;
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

  const setLanguage = (code) => {
    const v = i18nSetLang(code);
    setLang(v);
    setL(getStrings(v));
  };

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
      writeProfileStorage(payload);
      store.actions.setProfile({ id: "me", ...payload });
    }
    setSavedMsg(L.profile.saved);
    setTimeout(() => setSavedMsg(""), 1500);
    setIsEditing(false);
  };

  return {
    name, setName,
    age, setAge,
    photo, setPhoto,
    gender, setGender,
    interests, interestInput, setInterestInput,
    errors, savedMsg,
    isEditing, setIsEditing,
    L, lang, setLanguage,
    telegramUser,
    onPhotoChange,
    onInterestKeyDown,
    addInterest,
    removeInterest,
    onSave,
  };
}
