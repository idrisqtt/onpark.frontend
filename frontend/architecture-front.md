# Frontend Architecture Overview

This document summarizes the current frontend components, their responsibilities, and key data flows. It complements the application README.

## Routes and Entry

- `src/index.js`
  - CRA bootstrap. Renders `<App />`. Imports global styles. Initializes the app root.

- `src/App.js`
  - App shell with routing and bottom tab navigation.
  - Routes:
    - `/` → `MapPage` (map and nearby users)
    - `/messages` → `RequestsPage` (mock chat + requests)
    - `/profile` → `ProfilePage` (profile editor + language selection)
  - Integrates Telegram Mini App SDK (`@twa-dev/sdk`) via `WebApp.ready()` on mount.
  - Bottom nav shows an unread badge for Messages by reading `onpark_messages` from `localStorage`.

## Pages (Top‑Level Components)

- `src/pages/MapPage.js` — Map & Presence
  - Google Maps loader: Injects the JS API script dynamically. Reads API key from `REACT_APP_GOOGLE_MAPS_API_KEY` if provided.
  - Geolocation: “Locate Me” button centers map to the user, drops a marker and accuracy circle, and adjusts zoom.
  - Status selector: Four statuses at top‑right — Coffee ☕, Walk 🚶, Travel ✈️, Away 🚫. The active status colorizes the user’s geolocation marker and accuracy circle. Persisted in `localStorage:onpark_status`.
  - Shareable spot flow: For Coffee/Walk/Travel, user enters a map‑picking mode (crosshair cursor) then a modal prompts to write an inviting message. Creates a marker with an InfoWindow showing localized status label, the message, and a small avatar (uses `profile.photo` if present). Persisted in `localStorage:onpark_my_spot` and restored on load.
  - Mock users: On first successful geolocation, spawns two nearby mock users with placeholder photos. Their markers include an InfoWindow with avatar, name, status text and a “Send Request” action. Clicking avatars navigates to `/profile?user=<id>`.
  - Localization (EN/RU/KZ): All strings (locate button, prompts, actions, labels) are localized based on `localStorage:onpark_lang`.
  - Cleanup: Disposes markers, circles, InfoWindows and event listeners on unmount.

- `src/pages/ProfilePage.js` — Profile & Language
  - Language switch: EN / РУС / ҚАЗ selector in the page header. Persists to `localStorage:onpark_lang` and is consumed by the Map page.
  - Profile form: Name, age, interests, and optional photo upload (stored as data URL). Basic validation and save to `localStorage:profile`.
  - Localization: Labels, placeholders, errors, and actions are localized (EN/RU/KZ).

- `src/pages/RequestsPage.js` — Messages & Requests
  - Mock messaging UI seeded into `localStorage:onpark_messages` with two conversations (Anna, John).
  - Sidebar conversation list shows avatar, name, last message, badges for NEW/unread; clicking a conversation opens it.
  - Chat view shows message bubbles with timestamps and simple “Accept/Decline” actions for request‑type messages.
  - “View Profile” access: Avatars and a header button navigate to `/profile?user=<id>`.

## Shared State & Storage

- `onpark_lang` — current language code (`en` | `ru` | `kk`).
- `onpark_status` — current status (`coffee` | `walk` | `travel` | `away`).
- `onpark_my_spot` — shared spot `{ statusKey, lat, lng, message }`.
- `profile` — user profile `{ name, age, photo, interests[] }`.
- `onpark_messages` — mock messaging state with conversations, unread counts, and messages.

## Key UI Elements (MapPage)

- Google Maps container — fills viewport; initialized once script loads.
- LocateMe button — bottom‑right; triggers geolocation and mock user spawn (first time).
- Status selector — top‑right; 4 circle buttons with emoji and localized labels.
- Picking banner — top‑center; instructs user to tap the map; includes a Cancel action.
- Invite modal — centered; textarea to write a public invite message with localized actions (Save/Cancel).

## Navigation Patterns

- Profile deep link: Clicking avatars (on map or messages) routes to `/profile?user=<id>`. Currently serves as a placeholder; the profile page edits the local user profile.
- Bottom tabs in `App.js` provide quick navigation between Map, Messages, and Profile.

## Dependencies

- React 19, React Router DOM 7.
- Google Maps JavaScript API (loaded via `<script>` injection).
- Telegram Mini App SDK (`@twa-dev/sdk`) initialization only.

## Notes & Future Work

- Security: Invite message is injected into InfoWindow HTML. When sourced from others or a backend, sanitize/escape to prevent XSS.
- i18n: Map and Profile maintain their own inline translation objects. Consider extracting a shared i18n module.
- Data: Mock users and messages are local only. Replace with backend APIs for real multi‑user presence and chat.
- Cleanup: If no longer needed, remove `leaflet`/`react-leaflet` from `package.json` (Leaflet has been replaced by Google Maps).

