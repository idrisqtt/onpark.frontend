Here’s a focused, pre‑backend checklist to get the frontend clean, robust, and easy to integrate.

Architecture

Centralize i18n in a shared module; remove page‑local copies.
Extract common UI (Button, Modal, Avatar, Badge) and map helpers into src/components and src/lib.
Define shared constants/types for status keys and storage keys.
Remove unused Leaflet deps from package.json.
Data & State

Add a thin API client layer (stubs) with typed DTOs and adapters.
Introduce a simple global store (Context or minimal state lib) for auth/profile/lang.
Plan localStorage schema/versioning and migrations.
UX/UI

Add read‑only “Other User Profile” view for /profile?user=<id>.
Improve geolocation/pick flows with explicit permission and failure states.
Add empty states, skeletons/loaders, and toasts for actions (e.g., “Request sent”).
Map Experience

Sanitize or escape invite message before inserting into InfoWindow.
Add marker clustering/overlap handling and a “recenter” control.
Make status selector responsive (mobile/desktop) and keyboard accessible.
Accessibility & i18n

Ensure all interactive elements have labels, roles, and focus styles.
Localize Messages and App chrome (badges, buttons, placeholders).
Add date/number formatting via locale.
Testing & Tooling

Unit tests for i18n utils, storage helpers, and map init logic.
Component tests for MapPage flows (pick → invite → persist) and Profile form.
Optional MSW mock server to simulate backend APIs.
Performance

Lazy load routes; split Google Maps loader into its own chunk.
Debounce high‑frequency map events; avoid unnecessary re‑renders.
Compress uploaded photos client‑side (resize/crop).
Security & Privacy

XSS hardening for any HTML inserted into map info windows.
Limit photo size/type; add basic input validation.
Provide a privacy notice for location sharing; add “clear my spot” CTA.
PWA & Build

Enable PWA (manifest review, offline shell, SW) if desired.
Add error boundaries and runtime error reporting (e.g., Sentry) with env gating.
Define .env.example and document required vars.
If you want, I can start with:

Extracting a shared i18n module and localizing Messages + shared strings.
Creating Modal, Avatar, and Button components and refactoring usages.
Removing Leaflet packages and adding invite‑message sanitization.