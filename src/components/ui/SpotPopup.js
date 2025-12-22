// Utility to render a consistent map marker popup HTML string.
// We keep it as a plain string because Google Maps InfoWindow expects HTML, not React elements.
export function spotPopupHtml({ spot, statusLabel, sendButtonId, avatarId, profileLinkId, strings }) {
  const avatarSrc = spot.photoUrl || spot.photo || `https://i.pravatar.cc/64?u=${encodeURIComponent(String(spot.userId || spot.id || "user"))}`;
  const nameParts = [spot.firstName || spot.FirstName, spot.lastName || spot.LastName].filter(Boolean).join(" ");
  const userName = spot.name || spot.Name || nameParts || spot.userName || spot.userId || "User";
  const userAge = spot.age || spot.Age;
  const profileHref = `/profile?user=${encodeURIComponent(spot.userId || spot.id || "")}&from=messages`;
  const messageBlock = spot.message
    ? `<div style="margin-top:4px; color:#5f6368; word-break:break-word;">${spot.message}</div>`
    : "";
  const identityBlock = `
    <div style="margin-top:4px; font-size:13px; color:#202124;">
      <strong>${userName}</strong>${userAge ? ` · ${userAge}` : ""}
    </div>
  `;

  return `
    <div style="min-width:220px; line-height:1.3; display:flex; gap:10px; align-items:flex-start">
      <img id="${avatarId}" src="${avatarSrc}" alt="${userName}" style="width:32px;height:32px;border-radius:50%;object-fit:cover;border:1px solid rgba(0,0,0,0.1);cursor:pointer" />
      <div style="flex:1; min-width:0">
        <div style="display:flex; justify-content:space-between; gap:8px; align-items:center">
          <strong>${spot.statusIcon || ""} ${statusLabel(spot.status)}</strong>
          <a id="${profileLinkId}" href="${profileHref}" style="font-size:12px; color:#0ea5e9; text-decoration:none">${strings?.messages?.viewProfile || "View profile"}</a>
        </div>
        ${identityBlock}
        ${messageBlock}
        <button id="${sendButtonId}" style="margin-top:8px">${strings?.map?.sendRequest || "Send request"}</button>
      </div>
    </div>
  `;
}

export default spotPopupHtml;
