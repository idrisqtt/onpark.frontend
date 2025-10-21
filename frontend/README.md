# Getting Started with Create React App

This project was bootstrapped with [Create React App](https://github.com/facebook/create-react-app).

## Available Scripts

In the project directory, you can run:

### `npm start`

Runs the app in the development mode.\
Open [http://localhost:3000](http://localhost:3000) to view it in your browser.

The page will reload when you make changes.\
You may also see any lint errors in the console.

### `npm test`

Launches the test runner in the interactive watch mode.\
See the section about [running tests](https://facebook.github.io/create-react-app/docs/running-tests) for more information.

### `npm run build`

Builds the app for production to the `build` folder.\
It correctly bundles React in production mode and optimizes the build for the best performance.

The build is minified and the filenames include the hashes.\
Your app is ready to be deployed!

See the section about [deployment](https://facebook.github.io/create-react-app/docs/deployment) for more information.

### `npm run eject`

**Note: this is a one-way operation. Once you `eject`, you can't go back!**

If you aren't satisfied with the build tool and configuration choices, you can `eject` at any time. This command will remove the single build dependency from your project.

Instead, it will copy all the configuration files and the transitive dependencies (webpack, Babel, ESLint, etc) right into your project so you have full control over them. All of the commands except `eject` will still work, but they will point to the copied scripts so you can tweak them. At this point you're on your own.

You don't have to ever use `eject`. The curated feature set is suitable for small and middle deployments, and you shouldn't feel obligated to use this feature. However we understand that this tool wouldn't be useful if you couldn't customize it when you are ready for it.

## Learn More

You can learn more in the [Create React App documentation](https://facebook.github.io/create-react-app/docs/getting-started).

To learn React, check out the [React documentation](https://reactjs.org/).

## App Architecture and Features

This app is a Telegram‑style mini app with a map, messages, and profile.

Routes

- `/` — Map view rendered by `src/pages/MapPage.js`
- `/messages` — Simple mock chat in `src/pages/RequestsPage.js`
- `/profile` — Profile editor and language switch in `src/pages/ProfilePage.js`

Map Page (`src/pages/MapPage.js`)

- Google Maps loader: injects the Maps JS API script at runtime. Configure your API key via `REACT_APP_GOOGLE_MAPS_API_KEY`. If absent, the map still loads (but may be restricted).
- User location: “Locate Me” button uses the Geolocation API. Drops a blue marker with an accuracy circle and recenters the map.
- Status selector: Four statuses (Coffee ☕, Walk 🚶, Travel ✈️, Away 🚫) shown as colored circle buttons at the top‑right. The selected status colors your location marker.
- Shareable spot: Selecting Coffee/Walk/Travel prompts you to tap the map to pick a location, then asks for an inviting message. A marker is created with an InfoWindow that shows your status + message and a clickable avatar (links to `/profile`). The spot persists in `localStorage` and is restored on load.
- Mock users: When you press “Locate Me” the first time, two nearby mock users (with placeholder photos) are spawned. Clicking their markers shows an InfoWindow with avatar, name, status, and a “Send Request” button.
- Localization: UI strings on the map (buttons, prompts, labels) read the selected language from `localStorage:onpark_lang` and support English (en), Russian (ru), and Kazakh (kk).

Profile Page (`src/pages/ProfilePage.js`)

- Language switch: Buttons for EN / РУС / ҚАЗ at the top‑left. The choice is saved to `localStorage:onpark_lang` and used across the app.
- Profile data: Name, age, interests, and an optional photo (stored as a data URL). Saved to `localStorage:profile`. The map uses this photo on your shared spot if present.
- Validation: Basic checks for name, age range, and at least one interest.

Messages Page (`src/pages/RequestsPage.js`)

- Mock conversations persisted in `localStorage:onpark_messages` with “new/unread” badges, a chat view, and simple request accept/decline actions.

Persistence (localStorage keys)

- `onpark_lang` — current language code (`en`/`ru`/`kk`).
- `onpark_status` — current status key (`coffee`/`walk`/`travel`/`away`).
- `onpark_my_spot` — shared spot payload: `{ statusKey, lat, lng, message }`.
- `profile` — profile payload: `{ name, age, photo, interests[] }`.
- `onpark_messages` — messages model used by the mock Requests page.

Setup

- Create a `.env` file at the project root and add:

  ```bash
  REACT_APP_GOOGLE_MAPS_API_KEY=YOUR_KEY
  ```

- Run `npm start` and open the app. Use the Profile page to choose language and set a profile photo if desired.

## Backend Service (C#)

- The API lives in `../backend/` and targets .NET 8 minimal APIs with an in-memory data store that mirrors the frontend mocks.
- Run it locally with:
  ```bash
  cd ../backend
  dotnet restore
  dotnet run
  ```
  The development profile listens on `http://localhost:5088` (HTTP) and `https://localhost:7088` (HTTPS). A simple `/health` endpoint returns the service status.
- To wire the frontend to the backend, add `REACT_APP_API_BASE=http://localhost:5088` to `.env` (or point to your deployed URL) and restart `npm start`. Toggle `REACT_APP_API_MOCK=0` if you want to force live calls.
- Exposed endpoints:
  - `GET /profile` and `PUT /profile` — read/update the authenticated user profile.
  - `GET /spots` and `POST /spots` — list or create nearby meetup spots.
  - `GET /conversations` — fetch seeded conversations.
  - `POST /conversations/{id}/messages` — append a message to a conversation.
- The data store is currently in-memory; replace `InMemoryDataStore` with a database-backed service when you are ready for persistence and multi-user support.

Security & Notes

- The invite message is inserted into a Google Maps InfoWindow as HTML. If you ever source this text from other users or a backend, sanitize or escape it to prevent XSS.
- The map currently injects the Maps script directly. If you need stricter CSP, consider hosting a loader or using a wrapper library.
- Leaflet was replaced by Google Maps; dependencies `leaflet`/`react-leaflet` can be removed from `package.json` if no longer needed.

### Code Splitting

This section has moved here: [https://facebook.github.io/create-react-app/docs/code-splitting](https://facebook.github.io/create-react-app/docs/code-splitting)

### Analyzing the Bundle Size

This section has moved here: [https://facebook.github.io/create-react-app/docs/analyzing-the-bundle-size](https://facebook.github.io/create-react-app/docs/analyzing-the-bundle-size)

### Making a Progressive Web App

This section has moved here: [https://facebook.github.io/create-react-app/docs/making-a-progressive-web-app](https://facebook.github.io/create-react-app/docs/making-a-progressive-web-app)

### Advanced Configuration

This section has moved here: [https://facebook.github.io/create-react-app/docs/advanced-configuration](https://facebook.github.io/create-react-app/docs/advanced-configuration)

### Deployment

This section has moved here: [https://facebook.github.io/create-react-app/docs/deployment](https://facebook.github.io/create-react-app/docs/deployment)

### `npm run build` fails to minify

This section has moved here: [https://facebook.github.io/create-react-app/docs/troubleshooting#npm-run-build-fails-to-minify](https://facebook.github.io/create-react-app/docs/troubleshooting#npm-run-build-fails-to-minify)
