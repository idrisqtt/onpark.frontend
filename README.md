# onpark.me Frontend

Single-repo React app for the onpark mini-app experience. The backend has been split out, so everything you need to build and run the UI now lives at the repository root.

## Quick Start

```bash
npm install    # first run
npm start
```

The dev server listens on <http://localhost:3000>. Edits in `src/` hot reload automatically.

## Scripts

- `npm start` – run the development server.
- `npm test` – launch the interactive Jest runner.
- `npm run build` – create a production build in `build/`.
- `npm run eject` – copy CRA configuration in-place (one-way; avoid unless you need it).

## Environment

Create a `.env` file at the repo root for local development:

```bash
REACT_APP_GOOGLE_MAPS_API_KEY=your_key
REACT_APP_API_BASE=http://localhost:5088   # override the hosted API (leave unset to use https://onpark-api.azurewebsites.net)
REACT_APP_API_MOCK=1                       # set to 0 to call the configured API base
```

For production builds, copy `.env.production` (provided) or set the same variables in your deployment pipeline so the app points at the hosted API.

## Feature Overview

- **Map (`src/pages/MapPage.js`)** – Google Maps integration, live geolocation, shareable status markers, mocked nearby users, and localization (`onpark_lang`).
- **Messages (`src/pages/RequestsPage.js`)** – localStorage-backed mock conversations with accept/decline actions and unread badges.
- **Profile (`src/pages/ProfilePage.js`)** – name/age/interest editor with avatar upload and multilingual UI controls.

Key localStorage keys: `onpark_lang`, `onpark_status`, `onpark_my_spot`, `profile`, `onpark_messages`.

Security note: invite messages render inside a Google Maps InfoWindow as HTML. Sanitize any user-generated content before injecting it.

## Backend

The previous `.NET` backend has been removed from this repository. If you still run it separately, point `REACT_APP_API_BASE` at that service; otherwise leave it unset to call the hosted API at <https://onpark-api.azurewebsites.net/> or enable mock mode and the app will work entirely client-side.
