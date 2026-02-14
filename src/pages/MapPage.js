// src/pages/MapPage.js
import React from "react";
import { getLang, getStrings } from "../lib/i18n";
import { loadGoogleMaps } from "../services/map/loader";
import Button from "../components/ui/Button";
import Modal from "../components/ui/Modal";
import { getSpots, createSpot } from "../api/spotApi";
import { sendMessage } from "../api/conversationApi";
import { getProfile, getProfileById } from "../api/profileApi";
import { useToast } from "../app/providers/toast/ToastProvider";
import { useAuth } from "../state/authProvider";
import spotPopupHtml from "../components/ui/SpotPopup";

// Status toggles (top-right)
const STATUS = [
  { key: "coffee", label: "Coffee", color: "#db4437", icon: "☕" },
  { key: "walk", label: "Walk", color: "#0f9d58", icon: "🚶" },
  { key: "travel", label: "Travel", color: "#f4b400", icon: "✈️" },
  { key: "away", label: "Away", color: "#9aa0a6", icon: "🚫" },
];
const ALMATY_CENTER = { lat: 43.238949, lng: 76.889709 };
const ALMATY_ZOOM = 12;
const getProfileDisplayName = (profile) => {
  if (!profile) return "";
  const nameParts = [profile.FirstName || profile.firstName, profile.LastName || profile.lastName].filter(Boolean).join(" ");
  return profile.Name || profile.name || nameParts || "";
};
const getProfileDisplayAge = (profile) => {
  if (!profile) return "";
  return profile.Age || profile.age || "";
};

function MapPage() {
  const mapRef = React.useRef(null);
  const mapInstanceRef = React.useRef(null);
  const markersRef = React.useRef([]);
  const userMarkerRef = React.useRef(null);
  const userAccuracyRef = React.useRef(null);
  const mySpotMarkerRef = React.useRef(null);
  const mySpotInfoRef = React.useRef(null);
  const mapClickListenerRef = React.useRef(null);
  const conversationMapRef = React.useRef({});
  const [locating, setLocating] = React.useState(false);
  const [mapReady, setMapReady] = React.useState(false);
  const [mapError, setMapError] = React.useState(null);
  const [pickingStatus, setPickingStatus] = React.useState(null); // 'coffee' | 'walk' | 'travel' | null
  const [showInviteModal, setShowInviteModal] = React.useState(false);
  const [inviteText, setInviteText] = React.useState("");
  const pendingSpotRef = React.useRef(null); // { pos, statusKey }
  const profileCacheRef = React.useRef({ gender: "anon", photo: "" });
  const otherProfilesRef = React.useRef({}); // userId -> profile
  const GENDER_COLORS = { male: "#1a73e8", female: "#e91e63", anon: "#f4b400" };
  const toast = useToast();
  const { user: authUser, loading: authLoading } = useAuth();

  // Sync profile from AuthProvider when available; only fetch getProfile when not in Telegram
  React.useEffect(() => {
    if (authUser) {
      profileCacheRef.current = {
        id: authUser.id || authUser.Id || authUser.userId || "",
        gender: authUser.gender || "anon",
        photo: authUser.photoUrl || authUser.photo || "",
        photoUrl: authUser.photoUrl || authUser.photo || "",
      };
      return;
    }
    if (!authLoading) {
      let alive = true;
      getProfile()
        .then((res) => {
          const p = res?.data || res;
          if (!alive || !p) return;
          profileCacheRef.current = {
            id: p.id || p.Id || p.userId || "",
            gender: p.gender || "anon",
            photo: p.photoUrl || p.photo || "",
            photoUrl: p.photoUrl || p.photo || "",
          };
        })
        .catch(() => {});
      return () => { alive = false; };
    }
  }, [authUser, authLoading]);

  React.useEffect(() => {
    const meta = document.querySelector('meta[name="viewport"]');
    if (!meta) return;
    const previous = meta.getAttribute("content");
    meta.setAttribute("content", "width=device-width, initial-scale=1, user-scalable=yes");
    return () => {
      if (previous) meta.setAttribute("content", previous);
    };
  }, []);

  const sendRequestToUser = async (target) => {
    const name = target.name || "User";
    const text = target.status || target.message || "Hey! Want to connect?";
    try {
      const tid = toast.add({ message: `Sending to ${name}…`, duration: 0 });
      const existingConvId = conversationMapRef.current[target.id];
      const res = await sendMessage(existingConvId || String(target.id), text);
      const newId = (res?.conversation && res.conversation.id) || (res?.created ? res.conversationId : null);
      if (newId) {
        const nextMap = { ...conversationMapRef.current, [target.id]: newId };
        conversationMapRef.current = nextMap;
        try { localStorage.setItem("onpark_conversation_map", JSON.stringify(nextMap)); } catch {}
      }
      toast.update(tid, { message: `Request sent to ${name}` });
    } catch (err) {
      console.error("Failed to send request", err);
      toast.add({ message: "Failed to send request", type: "error" });
    }
  };

  function getProfileGender() {
    return profileCacheRef.current.gender || "anon";
  }

  const refreshMySpotFromApi = React.useCallback(async (gmaps, map, spotsOverride) => {
    if (!gmaps || !map) return;
    try {
      const spots = spotsOverride !== undefined ? spotsOverride : await getSpots();
      const meId = profileCacheRef.current.id || "me";
      const mine = spots.find((s) => String(s.userId) === String(meId));
      if (!mine) {
        if (mySpotMarkerRef.current) mySpotMarkerRef.current.setMap(null);
        if (mySpotInfoRef.current) mySpotInfoRef.current.close();
        mySpotMarkerRef.current = null;
        mySpotInfoRef.current = null;
        return;
      }
      const statusDef = STATUS.find((s) => s.key === mine.status);
      const icon = {
        path: gmaps.SymbolPath.CIRCLE,
        scale: 8,
        fillColor: statusDef ? statusDef.color : "#1a73e8",
        fillOpacity: 1,
        strokeColor: "white",
        strokeWeight: 2,
      };
      if (!mySpotMarkerRef.current) {
        mySpotMarkerRef.current = new gmaps.Marker({ position: mine.position, map, title: statusDef ? statusLabel(statusDef.key) : "Spot", icon });
      } else {
        mySpotMarkerRef.current.setPosition(mine.position);
        mySpotMarkerRef.current.setIcon(icon);
        mySpotMarkerRef.current.setTitle(statusDef ? statusLabel(statusDef.key) : "Spot");
        mySpotMarkerRef.current.setMap(map);
      }
      const mePhoto = profileCacheRef.current.photoUrl || profileCacheRef.current.photo || "";
      const fallback = "https://i.pravatar.cc/64?u=self";
      const msg = mine.message ? String(mine.message) : "";
      const content = `
        <div style="min-width:220px; display:flex; align-items:flex-start; gap:10px">
          <img id="avatar-me" src="${mePhoto || fallback}" alt="You" title="${L.map.viewProfile}" style="width:28px;height:28px;border-radius:50%;object-fit:cover;cursor:pointer;flex:0 0 auto;border:1px solid rgba(0,0,0,0.1)" />
          <div style="line-height:1.3; min-width:0">
            <div><strong>${statusDef ? statusDef.icon + " " + statusLabel(statusDef.key) : "Spot"}</strong></div>
            ${msg ? `<div style="margin-top:4px; color:#5f6368; word-break:break-word;">${msg}</div>` : ""}
          </div>
        </div>
      `;
      if (!mySpotInfoRef.current) {
        mySpotInfoRef.current = new gmaps.InfoWindow({ content });
        mySpotMarkerRef.current.addListener("click", () => {
          mySpotInfoRef.current.open({ anchor: mySpotMarkerRef.current, map });
        });
      } else {
        mySpotInfoRef.current.setContent(content);
      }
      gmaps.event.addListener(mySpotInfoRef.current, "domready", () => {
        const avatar = document.getElementById("avatar-me");
        if (avatar) avatar.onclick = () => { window.location.href = "/profile"; };
      });
    } catch (err) {
      console.warn("Failed to refresh my spot", err);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps -- L, statusLabel from i18n
  }, [STATUS]);

  function makeMarkerIcon(gmaps, { emoji, borderColor, size = 36 }) {
    const svg = `<?xml version="1.0" encoding="UTF-8"?>
      <svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 64 64">
        <circle cx="32" cy="32" r="28" fill="#ffffff" stroke="${borderColor}" stroke-width="6" />
        <text x="32" y="41" font-size="28" text-anchor="middle">${emoji || "•"}</text>
      </svg>`;
    const url = "data:image/svg+xml;charset=UTF-8," + encodeURIComponent(svg);
    return {
      url,
      scaledSize: new gmaps.Size(size, size),
      anchor: new gmaps.Point(size / 2, size / 2),
    };
  }

  // Language (EN/RU/KZ) via shared i18n
  const [lang, setLangState] = React.useState(() => getLang());
  React.useEffect(() => {
    try {
      const rawMap = localStorage.getItem("onpark_conversation_map");
      if (rawMap) conversationMapRef.current = JSON.parse(rawMap);
    } catch {}

    const onChange = () => setLangState(getLang());
    window.addEventListener("storage", onChange);
    window.addEventListener("i18n:change", onChange);
    return () => {
      window.removeEventListener("storage", onChange);
      window.removeEventListener("i18n:change", onChange);
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps -- L.map.viewProfile, statusLabel from i18n
  }, []);

  const L = getStrings(lang);
  const statusLabel = (key) => (L.status[key] || key);

  
  const [status, setStatus] = React.useState(() => {
    try {
      return localStorage.getItem("onpark_status") || "coffee";
    } catch {
      return "coffee";
    }
  });
  const activeColor = React.useMemo(() => {
    const found = STATUS.find((s) => s.key === status);
    return found ? found.color : "#db4437";
  }, [status]);

  // Loader moved to src/lib/maps

  React.useEffect(() => {
    let cancelled = false;
    loadGoogleMaps()
      .then((gmaps) => {
        if (cancelled || !mapRef.current) return;
        // Init map
        const center = ALMATY_CENTER;
        const map = new gmaps.Map(mapRef.current, {
          center,
          zoom: ALMATY_ZOOM,
          disableDefaultUI: true,
        });
        mapInstanceRef.current = map;
        setMapReady(true);

        markersRef.current = [];

        // Single getSpots() then apply my spot + other users' spots
        (async () => {
          const tid = toast.add({ message: "Loading spots…", duration: 200 });
          try {
            const list = await getSpots();
            const meId = profileCacheRef.current.id || "me";
            await refreshMySpotFromApi(gmaps, map, list);
            const others = list.filter((s) => String(s.userId) !== String(meId));
            others.forEach((spot) => {
              const def = STATUS.find((st) => st.key === spot.status) || STATUS[0];
              const marker = new gmaps.Marker({ position: spot.position, map, title: statusLabel(def.key) });
              // Gender unknown → anon border
              marker.setIcon(makeMarkerIcon(gmaps, { emoji: def.icon, borderColor: GENDER_COLORS.anon }));
              const cachedProfile = otherProfilesRef.current[spot.userId];
              const cachedName = getProfileDisplayName(cachedProfile);
              const cachedAge = getProfileDisplayAge(cachedProfile);
              const content = spotPopupHtml({
                spot: {
                  ...spot,
                  statusIcon: def.icon,
                  photo: cachedProfile?.photo || spot.photo,
                  photoUrl: cachedProfile?.photo || spot.photoUrl,
                  name: cachedName || spot.name || spot.userName,
                  age: cachedAge || spot.age,
                },
                statusLabel,
                sendButtonId: `send-${spot.id}`,
                avatarId: `avatar-${spot.id}`,
                profileLinkId: `profile-${spot.id}`,
                strings: L,
              });
              const info = new gmaps.InfoWindow({ content });
              const bindPopupHandlers = () => {
                const avatar = document.getElementById(`avatar-${spot.id}`);
                if (avatar) avatar.onclick = () => { window.location.href = `/profile?user=${encodeURIComponent(spot.userId || spot.id || "")}&from=messages`; };
                const profileLink = document.getElementById(`profile-${spot.id}`);
                if (profileLink) profileLink.onclick = (e) => {
                  e.preventDefault();
                  window.location.href = `/profile?user=${encodeURIComponent(spot.userId || spot.id || "")}&from=messages`;
                };
                const btn = document.getElementById(`send-${spot.id}`);
                if (btn) btn.onclick = () => sendRequestToUser({
                  id: spot.userId,
                  name: spot.userName || spot.userId || "User",
                  status: def ? statusLabel(def.key) : "",
                  message: spot.message || "",
                });
              };
              marker.addListener("click", () => info.open({ anchor: marker, map }));
              gmaps.event.addListener(info, "domready", () => {
                bindPopupHandlers();
                if (!cachedProfile && spot.userId) {
                  (async () => {
                    try {
                      const res = await getProfileById(spot.userId);
                      const prof = res?.data || null;
                      if (prof) {
                        otherProfilesRef.current[spot.userId] = prof;
                        const updatedContent = spotPopupHtml({
                          spot: {
                            ...spot,
                            statusIcon: def.icon,
                            photo: prof.photo || spot.photo,
                            photoUrl: prof.photoUrl || prof.photo || spot.photoUrl,
                            name: getProfileDisplayName(prof) || spot.name || spot.userName,
                            age: getProfileDisplayAge(prof) || spot.age,
                          },
                          statusLabel,
                          sendButtonId: `send-${spot.id}`,
                          avatarId: `avatar-${spot.id}`,
                          profileLinkId: `profile-${spot.id}`,
                          strings: L,
                        });
                        info.setContent(updatedContent);
                        gmaps.event.addListenerOnce(info, "domready", bindPopupHandlers);
                      }
                    } catch {}
                  })();
                }
              });
              markersRef.current.push({ marker, info });
            });
          } catch (err) {
            toast.add({ message: "Failed to load spots", type: "error" });
          } finally {
            toast.remove(tid);
          }
        })();
      })
      .catch((e) => {
        if (!cancelled) {
          setMapError(e?.message || "Google Maps failed to load");
        }
      });

    return () => {
      cancelled = true;
      // Cleanup markers
      if (markersRef.current.length) {
        markersRef.current.forEach(({ marker, info }) => {
          if (info) info.close();
          if (marker) marker.setMap(null);
        });
        markersRef.current = [];
      }
      if (userMarkerRef.current) {
        userMarkerRef.current.setMap(null);
        userMarkerRef.current = null;
      }
      if (userAccuracyRef.current) {
        userAccuracyRef.current.setMap(null);
        userAccuracyRef.current = null;
      }
      if (mySpotInfoRef.current) {
        mySpotInfoRef.current.close();
        mySpotInfoRef.current = null;
      }
      if (mySpotMarkerRef.current) {
        mySpotMarkerRef.current.setMap(null);
        mySpotMarkerRef.current = null;
      }
      if (mapClickListenerRef.current && window.google && window.google.maps) {
        window.google.maps.event.removeListener(mapClickListenerRef.current);
        mapClickListenerRef.current = null;
      }
      mapInstanceRef.current = null;
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps -- init once, deps are refs/stable
  }, [loadGoogleMaps]);

  const handleLocateMe = React.useCallback(() => {
    if (!mapInstanceRef.current || !(window.google && window.google.maps)) return;
    if (!navigator.geolocation) {
      alert("Geolocation is not supported by your browser.");
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords;
        const map = mapInstanceRef.current;
        const position = { lat: latitude, lng: longitude };
        map.panTo(position);
        if (map.getZoom() < 15) map.setZoom(15);
        setLocating(false);
      },
      (err) => {
        setLocating(false);
        const msg = err && err.message ? err.message : "Unable to get your location.";
        alert(msg);
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
  }, []);

  // When status changes, persist and update marker color if present
  React.useEffect(() => {
    try { localStorage.setItem("onpark_status", status); } catch {}
    if (userMarkerRef.current && window.google && window.google.maps) {
      const gmaps = window.google.maps;
      const def = STATUS.find((s) => s.key === status) || STATUS[0];
      const borderColor = GENDER_COLORS[getProfileGender()] || GENDER_COLORS.anon;
      userMarkerRef.current.setIcon(makeMarkerIcon(gmaps, { emoji: def.icon, borderColor }));
    }
    if (userAccuracyRef.current) {
      userAccuracyRef.current.setOptions({ strokeColor: activeColor, fillColor: activeColor });
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps -- GENDER_COLORS, getProfileGender stable
  }, [status, activeColor]);

  // Enable map click to choose a shared spot when pickingStatus is set
  React.useEffect(() => {
    const gmaps = window.google && window.google.maps;
    const map = mapInstanceRef.current;
    if (!gmaps || !map) return;

    if (pickingStatus) {
      // Show instruction toast via InfoWindow at map center-ish? Use overlay div instead; see JSX below.
      // Attach click listener
      map.setOptions({ draggableCursor: "crosshair" });
      mapClickListenerRef.current = gmaps.event.addListener(map, "click", (e) => {
        const latLng = e.latLng;
        const pos = { lat: latLng.lat(), lng: latLng.lng() };
        const def = STATUS.find((s) => s.key === pickingStatus);

        if (!mySpotMarkerRef.current) {
          mySpotMarkerRef.current = new gmaps.Marker({
            position: pos,
            map,
            title: def ? statusLabel(def.key) : "Spot",
            icon: makeMarkerIcon(gmaps, { emoji: def ? def.icon : "•", borderColor: GENDER_COLORS.anon }),
          });
          mySpotInfoRef.current = new gmaps.InfoWindow({
            content: `<div><strong>${def ? def.icon + " " + statusLabel(def.key) : "Spot"}</strong></div>`,
          });
          mySpotMarkerRef.current.addListener("click", () => {
            mySpotInfoRef.current.open({ anchor: mySpotMarkerRef.current, map });
          });
        } else {
          mySpotMarkerRef.current.setPosition(pos);
          mySpotMarkerRef.current.setTitle(def ? statusLabel(def.key) : "Spot");
          mySpotMarkerRef.current.setIcon(makeMarkerIcon(gmaps, { emoji: def ? def.icon : "•", borderColor: GENDER_COLORS.anon }));
          if (mySpotInfoRef.current) {
            mySpotInfoRef.current.setContent(`<div><strong>${def ? def.icon + " " + statusLabel(def.key) : "Spot"}</strong></div>`);
          }
          mySpotMarkerRef.current.setMap(map);
        }

        // Ask for inviting message before persisting
        pendingSpotRef.current = { pos, statusKey: pickingStatus };
        setInviteText("");
        setShowInviteModal(true);
        setPickingStatus(null);
      });
    }

    return () => {
      if (gmaps && mapClickListenerRef.current) {
        gmaps.event.removeListener(mapClickListenerRef.current);
        mapClickListenerRef.current = null;
      }
      if (map) map.setOptions({ draggableCursor: null });
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps -- statusLabel, GENDER_COLORS from i18n/constants
  }, [pickingStatus, STATUS]);

  // Center map to current location when map is ready (no marker)
  React.useEffect(() => {
    if (!mapReady || !navigator.geolocation) {
      const map = mapInstanceRef.current;
      if (map) {
        map.setCenter(ALMATY_CENTER);
        if (map.getZoom() < ALMATY_ZOOM) map.setZoom(ALMATY_ZOOM);
      }
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const map = mapInstanceRef.current;
        if (!map) return;
        const position = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        map.setCenter(position);
        if (map.getZoom() < 14) map.setZoom(14);
      },
      () => {
        const map = mapInstanceRef.current;
        if (!map) return;
        map.setCenter(ALMATY_CENTER);
        if (map.getZoom() < ALMATY_ZOOM) map.setZoom(ALMATY_ZOOM);
      },
      { enableHighAccuracy: true, timeout: 8000, maximumAge: 60000 }
    );
  }, [mapReady]);

  // Save/cancel invite message after picking a spot
  const handleInviteSave = React.useCallback(async () => {
    const gmaps = window.google && window.google.maps;
    const map = mapInstanceRef.current;
    if (!gmaps || !map) return;
    const pending = pendingSpotRef.current;
    if (!pending || !mySpotMarkerRef.current) {
      setShowInviteModal(false);
      return;
    }
    const def = STATUS.find((s) => s.key === pending.statusKey);
    const color = def ? def.color : "#1a73e8";
    const pos = pending.pos;

    // Ensure marker exists and set correct color
    const icon = (mySpotMarkerRef.current.getIcon && mySpotMarkerRef.current.getIcon()) || {};
    mySpotMarkerRef.current.setIcon({ ...icon, fillColor: color });
    mySpotMarkerRef.current.setPosition(pos);
    mySpotMarkerRef.current.setMap(map);

    // Build InfoWindow content with avatar and message
    const mePhoto = profileCacheRef.current.photo || "";
    const fallback = "https://i.pravatar.cc/64?u=self";
    const safeMsg = inviteText.trim();
    const content = `
      <div style="min-width:220px; display:flex; align-items:flex-start; gap:10px">
        <img id="avatar-me" src="${mePhoto || fallback}" alt="You" title="${L.map.viewProfile}" style="width:28px;height:28px;border-radius:50%;object-fit:cover;cursor:pointer;flex:0 0 auto;border:1px solid rgba(0,0,0,0.1)" />
        <div style="line-height:1.3; min-width:0">
          <div><strong>${def ? def.icon + " " + statusLabel(def.key) : "Spot"}</strong></div>
          ${safeMsg ? `<div style="margin-top:4px; color:#5f6368; word-break:break-word;">${safeMsg}</div>` : ""}
        </div>
      </div>
    `;
    if (!mySpotInfoRef.current) {
      mySpotInfoRef.current = new gmaps.InfoWindow({ content });
    } else {
      mySpotInfoRef.current.setContent(content);
    }
    gmaps.event.addListenerOnce(mySpotInfoRef.current, "domready", () => {
      const avatar = document.getElementById("avatar-me");
      if (avatar) avatar.onclick = () => { window.location.href = "/profile"; };
    });
    mySpotInfoRef.current.open({ anchor: mySpotMarkerRef.current, map });

    // Persist
    const tid = toast.add({ message: "Publishing spot…", duration: 0 });
    try {
      await createSpot({ status: pending.statusKey, position: pos, message: safeMsg });
      await refreshMySpotFromApi(gmaps, map); // ensure only server spot is shown
      toast.add({ message: "Spot published", type: "success" });
    } catch {
      toast.add({ message: "Failed to publish spot", type: "error" });
    } finally {
      toast.remove(tid);
    }

    setShowInviteModal(false);
    pendingSpotRef.current = null;
  // eslint-disable-next-line react-hooks/exhaustive-deps -- L, statusLabel, toast from context
  }, [inviteText, STATUS]);

  const handleInviteCancel = React.useCallback(() => {
    setShowInviteModal(false);
    // Keep the temporary marker but do not persist/update message
    pendingSpotRef.current = null;
  }, []);

  return (
    <div style={{ position: "absolute", inset: 0 }}>
      <div ref={mapRef} style={{ height: "100%", width: "100%" }} />
      {!mapReady && (
        <div
          style={{
            position: "absolute",
            inset: 0,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            background: "#f1f5f9",
            color: "#64748b",
            fontSize: 14,
            zIndex: 1,
            padding: 24,
            textAlign: "center",
          }}
          aria-live="polite"
        >
          {mapError ? (
            <>
              <p style={{ margin: 0, color: "#b91c1c" }}>{mapError}</p>
              <p style={{ margin: "12px 0 0", fontSize: 12 }}>Add REACT_APP_GOOGLE_MAPS_API_KEY to .env</p>
            </>
          ) : (
            "Loading map…"
          )}
        </div>
      )}
      {/* Status Toggle - top right */}
      <div
        style={{
          position: "absolute",
          top: 12,
          right: 12,
          display: "flex",
          flexDirection: "column",
          gap: 10,
          padding: 8,
          background: "white",
          borderRadius: 12,
          border: "1px solid rgba(0,0,0,0.1)",
          boxShadow: "0 2px 8px rgba(0,0,0,0.12)",
        }}
      >
        {STATUS.map((s) => (
          <button
            key={s.key}
            onClick={() => {
              setStatus(s.key);
              if (s.key === "coffee" || s.key === "walk" || s.key === "travel") {
                setPickingStatus(s.key);
              } else {
                // Unavailable clears my spot
                setPickingStatus(null);
                if (mySpotInfoRef.current) { mySpotInfoRef.current.close(); }
                if (mySpotMarkerRef.current) { mySpotMarkerRef.current.setMap(null); }
                mySpotInfoRef.current = null;
                mySpotMarkerRef.current = null;
              }
            }}
            aria-label={statusLabel(s.key)}
            title={statusLabel(s.key)}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
              padding: "4px 6px",
              borderRadius: 10,
              border: status === s.key ? "2px solid #202124" : "1px solid rgba(0,0,0,0.15)",
              background: "transparent",
              cursor: "pointer",
            }}
          >
            <span
              style={{
                width: 28,
                height: 28,
                borderRadius: "50%",
                background: s.color,
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: 16,
                lineHeight: 1,
                color: "#fff",
                boxShadow: status === s.key ? "0 0 0 2px rgba(32,33,36,0.15)" : "none",
              }}
            >
              <span aria-hidden>{s.icon}</span>
            </span>
            <span style={{ fontSize: 12, color: "#202124" }}>{statusLabel(s.key)}</span>
          </button>
        ))}
      </div>

      {/* Picking overlay */}
      {pickingStatus && (
        <div
          style={{
            position: "absolute",
            top: 12,
            left: "50%",
            transform: "translateX(-50%)",
            background: "white",
            border: "1px solid rgba(0,0,0,0.1)",
            borderRadius: 12,
            padding: "8px 12px",
            boxShadow: "0 2px 8px rgba(0,0,0,0.12)",
            display: "flex",
            alignItems: "center",
            gap: 10,
            zIndex: 2,
          }}
        >
          <span style={{ fontSize: 13 }}>
            {L.map.promptPick(statusLabel(pickingStatus))}
          </span>
          <button
            onClick={() => setPickingStatus(null)}
            style={{
              padding: "6px 10px",
              borderRadius: 8,
              border: "1px solid rgba(0,0,0,0.1)",
              background: "white",
              cursor: "pointer",
            }}
          >
            {L.map.cancel}
          </button>
        </div>
      )}

      <Modal open={showInviteModal} title={L.map.inviteTitle} onClose={handleInviteCancel}
        footer={[
          <Button key="cancel" variant="outline" size="sm" onClick={handleInviteCancel}>{L.map.cancel}</Button>,
          <Button key="save" variant="primary" size="sm" onClick={handleInviteSave}>{L.map.save}</Button>,
        ]}
      >
        <div style={{ fontSize: 12, color: "#5f6368", marginBottom: 8 }}>
          {L.map.inviteHelp}
        </div>
        <textarea
          value={inviteText}
          onChange={(e) => setInviteText(e.target.value)}
          rows={3}
          placeholder="E.g., Free for coffee near here for the next 30 min"
          style={{ width: "100%", borderRadius: 8, border: "1px solid #dadce0", padding: 8, resize: "vertical" }}
        />
      </Modal>
      <div style={{ position: "absolute", right: 12, bottom: 12 }}>
        <Button onClick={handleLocateMe} disabled={locating} variant="outline">
          {locating ? L.map.locating : L.map.locateMe}
        </Button>
      </div>
    </div>
  );
}

export default MapPage;
