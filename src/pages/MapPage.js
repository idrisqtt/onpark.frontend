// src/pages/MapPage.js
import React from "react";

const users = [
  {
    id: 1,
    name: "Anna",
    lat: 51.505,
    lng: -0.09,
    status: "Coffee?",
    photo: "https://i.pravatar.cc/64?img=32",
  },
  {
    id: 2,
    name: "John",
    lat: 51.51,
    lng: -0.1,
    status: "Walk?",
    photo: "https://i.pravatar.cc/64?img=15",
  },
];

function MapPage() {
  const mapRef = React.useRef(null);
  const mapInstanceRef = React.useRef(null);
  const markersRef = React.useRef([]);
  const userMarkerRef = React.useRef(null);
  const userAccuracyRef = React.useRef(null);
  const mySpotMarkerRef = React.useRef(null);
  const mySpotInfoRef = React.useRef(null);
  const mapClickListenerRef = React.useRef(null);
  const [locating, setLocating] = React.useState(false);
  const [pickingStatus, setPickingStatus] = React.useState(null); // 'coffee' | 'walk' | 'travel' | null
  const [showInviteModal, setShowInviteModal] = React.useState(false);
  const [inviteText, setInviteText] = React.useState("");
  const pendingSpotRef = React.useRef(null); // { pos, statusKey }
  const spawnedMockRef = React.useRef(false);

  // Language (EN/RU/KZ) with simple inline translations
  const [lang, setLang] = React.useState(() => {
    try { return localStorage.getItem("onpark_lang") || "ru"; } catch { return "ru"; }
  });
  const T = {
    en: {
      status: { coffee: "Coffee", walk: "Walk", travel: "Travel", away: "Away" },
      locateMe: "Locate Me",
      locating: "Locating…",
      sendRequest: "Send Request",
      promptPick: (s) => `Tap on the map to set your ${s} location`,
      inviteTitle: "Write an inviting message",
      inviteHelp: "Others will see this at your chosen spot.",
      cancel: "Cancel",
      save: "Save",
      viewProfile: "View profile",
      ru: "Рус",
      kk: "Қаз",
      en: "Eng",
    },
    ru: {
      status: { coffee: "Кофе", walk: "Прогулка", travel: "Путешествие", away: "Недоступен" },
      locateMe: "Где я",
      locating: "Определение…",
      sendRequest: "Отправить запрос",
      promptPick: (s) => `Нажмите на карту, чтобы указать место для ${s}`,
      inviteTitle: "Напишите приглашение",
      inviteHelp: "Это увидят другие пользователи в выбранной точке.",
      cancel: "Отмена",
      save: "Сохранить",
      viewProfile: "Открыть профиль",
      ru: "Рус",
      kk: "Қаз",
    },
    kk: {
      status: { coffee: "Кофе", walk: "Серуен", travel: "Саяхат", away: "Қолжетімсіз" },
      locateMe: "Менің орным",
      locating: "Анықталуда…",
      sendRequest: "Сұраныс жіберу",
      promptPick: (s) => `Картаға түртіп, ${s} орнын көрсетіңіз`,
      inviteTitle: "Шақыру хабарламасы",
      inviteHelp: "Бұл хабарды таңдаған жерде басқалар көреді.",
      cancel: "Болдырмау",
      save: "Сақтау",
      viewProfile: "Профильді ашу",
      ru: "Рус",
      kk: "Қаз",
    },
  };
  const L = T[lang] || T.ru;
  const statusLabel = (key) => (L.status[key] || key);

  // Status toggles (top-right)
  const STATUS = [
    { key: "coffee", label: "Coffee", color: "#db4437", icon: "☕" },
    { key: "walk", label: "Walk", color: "#0f9d58", icon: "🚶" },
    { key: "travel", label: "Travel", color: "#f4b400", icon: "✈️" },
    { key: "away", label: "Away", color: "#9aa0a6", icon: "🚫" },
  ];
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

  // Simple loader to inject Google Maps JS API if needed
  const loadGoogleMaps = React.useCallback(() => {
    return new Promise((resolve, reject) => {
      if (window.google && window.google.maps) {
        resolve(window.google.maps);
        return;
      }
      const existing = document.querySelector('script[data-role="google-maps-api"]');
      if (existing) {
        existing.addEventListener("load", () => resolve(window.google.maps));
        existing.addEventListener("error", reject);
        return;
      }

      const apiKey = process.env.REACT_APP_GOOGLE_MAPS_API_KEY || ""; // set in env
      const script = document.createElement("script");
      script.type = "text/javascript";
      script.async = true;
      script.defer = true;
      script.dataset.role = "google-maps-api";
      const base = "https://maps.googleapis.com/maps/api/js";
      script.src = apiKey ? `${base}?key=${apiKey}` : base;
      script.onload = () => resolve(window.google.maps);
      script.onerror = (e) => reject(e);
      document.head.appendChild(script);
    });
  }, []);

  React.useEffect(() => {
    let cancelled = false;
    loadGoogleMaps()
      .then((gmaps) => {
        if (cancelled || !mapRef.current) return;
        // Init map
        const center = { lat: 51.505, lng: -0.09 };
        const map = new gmaps.Map(mapRef.current, {
          center,
          zoom: 13,
          disableDefaultUI: true,
        });
        mapInstanceRef.current = map;

        // Add markers with InfoWindows
        const created = users.map((u) => {
          const marker = new gmaps.Marker({
            position: { lat: u.lat, lng: u.lng },
            map,
            title: u.name,
          });

          const photo = u.photo || "https://i.pravatar.cc/64?u=" + encodeURIComponent(String(u.id));
          const content = `
            <div style="min-width:200px; display:flex; align-items:flex-start; gap:10px">
              <img id="avatar-user-${u.id}" src="${photo}" alt="${u.name}" title="${L.viewProfile}" style="width:28px;height:28px;border-radius:50%;object-fit:cover;cursor:pointer;flex:0 0 auto;border:1px solid rgba(0,0,0,0.1)" />
              <div style="line-height:1.3; min-width:0">
                <div><strong>${u.name}</strong></div>
                <div style="color:#5f6368; word-break:break-word;">${u.status || ""}</div>
                <button id="send-${u.id}" style="margin-top:6px">${L.sendRequest}</button>
              </div>
            </div>
          `;
          const info = new gmaps.InfoWindow({ content });

          marker.addListener("click", () => {
            info.open({ anchor: marker, map });
          });

          // Attach click handlers when InfoWindow DOM is ready
          gmaps.event.addListener(info, "domready", () => {
            const btn = document.getElementById(`send-${u.id}`);
            if (btn) {
              btn.onclick = () => {
                // Placeholder action – integrate real handler as needed
                alert(`Request sent to ${u.name}`);
              };
            }
            const avatar = document.getElementById(`avatar-user-${u.id}`);
            if (avatar) {
              avatar.onclick = () => {
                try {
                  window.location.href = `/profile?user=${encodeURIComponent(u.id)}`;
                } catch {
                  window.location.href = "/profile";
                }
              };
            }
          });

          return { marker, info };
        });
        markersRef.current = created;

        // Restore my shared spot if saved
        try {
          const raw = localStorage.getItem("onpark_my_spot");
          if (raw) {
            const saved = JSON.parse(raw);
            if (saved && saved.lat && saved.lng && saved.statusKey) {
              const statusDef = STATUS.find((s) => s.key === saved.statusKey);
              const color = statusDef ? statusDef.color : "#1a73e8";
              const icon = {
                path: gmaps.SymbolPath.CIRCLE,
                scale: 8,
                fillColor: color,
                fillOpacity: 1,
                strokeColor: "white",
                strokeWeight: 2,
              };
              mySpotMarkerRef.current = new gmaps.Marker({
                position: { lat: saved.lat, lng: saved.lng },
                map,
                title: `${statusDef ? statusLabel(statusDef.key) : "Spot"}`,
                icon,
              });
              // Prefer user's profile photo if available
              let mePhoto = "";
              try {
                const rawProfile = localStorage.getItem("profile");
                if (rawProfile) {
                  const p = JSON.parse(rawProfile);
                  mePhoto = (p && p.photo) ? p.photo : "";
                }
              } catch {}
              const fallback = "https://i.pravatar.cc/64?u=self";
              const msg = saved.message ? String(saved.message) : "";
              const content = `
                <div style=\"min-width:220px; display:flex; align-items:flex-start; gap:10px\">\n                  <img id=\"avatar-me\" src=\"${mePhoto || fallback}\" alt=\"You\" title=\"${L.viewProfile}\" style=\"width:28px;height:28px;border-radius:50%;object-fit:cover;cursor:pointer;flex:0 0 auto;border:1px solid rgba(0,0,0,0.1)\" />\n                  <div style=\"line-height:1.3; min-width:0\">\n                    <div><strong>${statusDef ? statusDef.icon + " " + statusLabel(statusDef.key) : "Spot"}</strong></div>\n                    ${msg ? `<div style=\\\"margin-top:4px; color:#5f6368; word-break:break-word;\\\">${msg}</div>` : ""}\n                  </div>\n                </div>
              `;
              mySpotInfoRef.current = new gmaps.InfoWindow({ content });
              mySpotMarkerRef.current.addListener("click", () => {
                mySpotInfoRef.current.open({ anchor: mySpotMarkerRef.current, map });
              });
              gmaps.event.addListener(mySpotInfoRef.current, "domready", () => {
                const avatar = document.getElementById("avatar-me");
                if (avatar) avatar.onclick = () => { window.location.href = "/profile"; };
              });
            }
          }
        } catch {}
      })
      .catch((e) => {
        // eslint-disable-next-line no-console
        console.error("Failed to load Google Maps API", e);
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
        const { latitude, longitude, accuracy } = pos.coords;
        const gmaps = window.google.maps;
        const map = mapInstanceRef.current;
        const position = { lat: latitude, lng: longitude };

        // Create or update the user's marker, use status color
        if (!userMarkerRef.current) {
          userMarkerRef.current = new gmaps.Marker({
            position,
            map,
            title: "Your location",
            icon: {
              path: gmaps.SymbolPath.CIRCLE,
              scale: 8,
              fillColor: activeColor,
              fillOpacity: 1,
              strokeColor: "white",
              strokeWeight: 2,
            },
          });
        } else {
          userMarkerRef.current.setPosition(position);
          userMarkerRef.current.setMap(map);
          const icon = userMarkerRef.current.getIcon() || {};
          userMarkerRef.current.setIcon({ ...icon, fillColor: activeColor });
        }

        // Accuracy circle (~radius in meters)
        if (!userAccuracyRef.current) {
          userAccuracyRef.current = new gmaps.Circle({
            strokeColor: activeColor,
            strokeOpacity: 0.4,
            strokeWeight: 1,
            fillColor: activeColor,
            fillOpacity: 0.1,
            map,
            center: position,
            radius: Math.max(accuracy || 0, 10),
          });
        } else {
          userAccuracyRef.current.setCenter(position);
          userAccuracyRef.current.setRadius(Math.max(accuracy || 0, 10));
          userAccuracyRef.current.setMap(map);
          userAccuracyRef.current.setOptions({ strokeColor: activeColor, fillColor: activeColor });
        }

        // Center and zoom in a bit
        map.panTo(position);
        if (map.getZoom() < 15) map.setZoom(15);

        // Spawn two mock users near you (once)
        if (!spawnedMockRef.current) {
          const baseLat = position.lat;
          const baseLng = position.lng;
          const offsets = [
            { dLat: 0.0007, dLng: 0.0009, name: "Ella", status: "Coffee?", photo: "https://i.pravatar.cc/64?img=47" },
            { dLat: -0.0006, dLng: 0.0005, name: "Max", status: "Walk?", photo: "https://i.pravatar.cc/64?img=12" },
          ];
          offsets.forEach((o, i) => {
            const u = {
              id: 1000 + i,
              name: o.name,
              lat: baseLat + o.dLat,
              lng: baseLng + o.dLng,
              status: o.status,
              photo: o.photo,
            };
            const marker = new gmaps.Marker({
              position: { lat: u.lat, lng: u.lng },
              map,
              title: u.name,
            });
            const photo = u.photo || "https://i.pravatar.cc/64?u=" + encodeURIComponent(String(u.id));
            const content = `
              <div style="min-width:200px; display:flex; align-items:flex-start; gap:10px">
                <img id="avatar-user-${u.id}" src="${photo}" alt="${u.name}" title="${L.viewProfile}" style="width:28px;height:28px;border-radius:50%;object-fit:cover;cursor:pointer;flex:0 0 auto;border:1px solid rgba(0,0,0,0.1)" />
                <div style="line-height:1.3; min-width:0">
                  <div><strong>${u.name}</strong></div>
                  <div style="color:#5f6368; word-break:break-word;">${u.status || ""}</div>
                  <button id="send-${u.id}" style="margin-top:6px">${L.sendRequest}</button>
                </div>
              </div>
            `;
            const info = new gmaps.InfoWindow({ content });
            marker.addListener("click", () => info.open({ anchor: marker, map }));
            gmaps.event.addListener(info, "domready", () => {
              const btn = document.getElementById(`send-${u.id}`);
              if (btn) btn.onclick = () => alert(`Request sent to ${u.name}`);
              const avatar = document.getElementById(`avatar-user-${u.id}`);
              if (avatar) {
                avatar.onclick = () => {
                  try { window.location.href = `/profile?user=${encodeURIComponent(u.id)}`; }
                  catch { window.location.href = "/profile"; }
                };
              }
            });
            markersRef.current.push({ marker, info });
          });
          spawnedMockRef.current = true;
        }

        setLocating(false);
      },
      (err) => {
        setLocating(false);
        const msg = err && err.message ? err.message : "Unable to get your location.";
        alert(msg);
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
  }, [activeColor]);

  // When status changes, persist and update marker color if present
  React.useEffect(() => {
    try { localStorage.setItem("onpark_status", status); } catch {}
    if (userMarkerRef.current && window.google && window.google.maps) {
      const icon = userMarkerRef.current.getIcon() || {};
      userMarkerRef.current.setIcon({ ...icon, fillColor: activeColor });
    }
    if (userAccuracyRef.current) {
      userAccuracyRef.current.setOptions({ strokeColor: activeColor, fillColor: activeColor });
    }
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
        const color = def ? def.color : "#1a73e8";

        if (!mySpotMarkerRef.current) {
          mySpotMarkerRef.current = new gmaps.Marker({
            position: pos,
            map,
            title: def ? statusLabel(def.key) : "Spot",
            icon: {
              path: gmaps.SymbolPath.CIRCLE,
              scale: 8,
              fillColor: color,
              fillOpacity: 1,
              strokeColor: "white",
              strokeWeight: 2,
            },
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
          const icon = mySpotMarkerRef.current.getIcon() || {};
          mySpotMarkerRef.current.setIcon({ ...icon, fillColor: color });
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
  }, [pickingStatus, STATUS]);

  // Save/cancel invite message after picking a spot
  const handleInviteSave = React.useCallback(() => {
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
    // Try to show user's profile photo if set
    let mePhoto = "";
    try {
      const rawProfile = localStorage.getItem("profile");
      if (rawProfile) { const p = JSON.parse(rawProfile); mePhoto = p?.photo || ""; }
    } catch {}
    const fallback = "https://i.pravatar.cc/64?u=self";
    const safeMsg = inviteText.trim();
    const content = `
      <div style="min-width:220px; display:flex; align-items:flex-start; gap:10px">
        <img id="avatar-me" src="${mePhoto || fallback}" alt="You" title="${L.viewProfile}" style="width:28px;height:28px;border-radius:50%;object-fit:cover;cursor:pointer;flex:0 0 auto;border:1px solid rgba(0,0,0,0.1)" />
        <div style="line-height:1.3; min-width:0">
          <div><strong>${def ? def.icon + " " + statusLabel(def.key) : "Spot"}</strong></div>
          ${safeMsg ? `<div style=\"margin-top:4px; color:#5f6368; word-break:break-word;\">${safeMsg}</div>` : ""}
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
    try {
      localStorage.setItem(
        "onpark_my_spot",
        JSON.stringify({ statusKey: pending.statusKey, lat: pos.lat, lng: pos.lng, message: safeMsg })
      );
    } catch {}

    setShowInviteModal(false);
    pendingSpotRef.current = null;
  }, [inviteText, STATUS]);

  const handleInviteCancel = React.useCallback(() => {
    setShowInviteModal(false);
    // Keep the temporary marker but do not persist/update message
    pendingSpotRef.current = null;
  }, []);

  return (
    <div style={{ position: "absolute", inset: 0 }}>
      <div ref={mapRef} style={{ height: "100%", width: "100%" }} />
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
                try { localStorage.removeItem("onpark_my_spot"); } catch {}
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
            {L.promptPick(statusLabel(pickingStatus))}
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
            {L.cancel}
          </button>
        </div>
      )}

      {/* Invite message modal */}
      {showInviteModal && (
        <div
          style={{
            position: "absolute",
            left: "50%",
            top: "50%",
            transform: "translate(-50%, -50%)",
            width: "min(92%, 360px)",
            background: "white",
            border: "1px solid rgba(0,0,0,0.12)",
            borderRadius: 12,
            boxShadow: "0 8px 24px rgba(0,0,0,0.2)",
            padding: 12,
            zIndex: 3,
          }}
        >
          <div style={{ marginBottom: 8, fontWeight: 600 }}>{L.inviteTitle}</div>
          <div style={{ fontSize: 12, color: "#5f6368", marginBottom: 8 }}>
            {L.inviteHelp}
          </div>
          <textarea
            value={inviteText}
            onChange={(e) => setInviteText(e.target.value)}
            rows={3}
            placeholder="E.g., Free for coffee near here for the next 30 min"
            style={{ width: "100%", borderRadius: 8, border: "1px solid #dadce0", padding: 8, resize: "vertical" }}
          />
          <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 10 }}>
            <button onClick={handleInviteCancel} style={{
              padding: "8px 10px", borderRadius: 8, border: "1px solid rgba(0,0,0,0.1)", background: "white", cursor: "pointer"
            }}>{L.cancel}</button>
            <button onClick={handleInviteSave} style={{
              padding: "8px 10px", borderRadius: 8, border: "1px solid #1a73e8", background: "#1a73e8", color: "white", cursor: "pointer"
            }}>{L.save}</button>
          </div>
        </div>
      )}
      <button
        onClick={handleLocateMe}
        disabled={locating}
        style={{
          position: "absolute",
          right: 12,
          bottom: 12,
          padding: "10px 14px",
          borderRadius: 12,
          border: "1px solid rgba(0,0,0,0.1)",
          background: "white",
          boxShadow: "0 2px 8px rgba(0,0,0,0.15)",
          cursor: "pointer",
        }}
      >
        {locating ? L.locating : L.locateMe}
      </button>
    </div>
  );
}

export default MapPage;
