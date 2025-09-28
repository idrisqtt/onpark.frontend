// src/App.tsx
import { useEffect } from "react";
import { BrowserRouter as Router, Routes, Route, Link } from "react-router-dom";
import WebApp from "@twa-dev/sdk"; // Telegram Mini App SDK
import "./App.css";

import MapPage from "./pages/MapPage";
import RequestsPage from "./pages/RequestsPage";
import ProfilePage from "./pages/ProfilePage";

function App() {
  useEffect(() => {
    WebApp.ready();
  }, []);

  return (
    <Router>
      <div className="app">
        <header className="header">Hello 👋</header>
        <main className="content">
          <Routes>
            <Route path="/" element={<MapPage />} />
            <Route path="/messages" element={<RequestsPage />} />
            <Route path="/profile" element={<ProfilePage />} />
          </Routes>
        </main>

        <nav className="bottom-menu">
          <div className="grabber-container">
            <div className="grabber" />
          </div>
          <div className="tabs">
            <Link to="/">Map</Link>
            <Link to="/messages">Messages</Link>
            <Link to="/profile">Profile</Link>
          </div>
        </nav>
      </div>
    </Router>
  );
}

export default App;
