// src/pages/MapPage.tsx
import { MapContainer, TileLayer, Marker, Popup } from "react-leaflet";

const users = [
  { id: 1, name: "Anna", lat: 51.505, lng: -0.09, status: "Coffee?" },
  { id: 2, name: "John", lat: 51.51, lng: -0.1, status: "Walk?" },
];

function MapPage() {
  return (
    <div style={{ position: "absolute", inset: 0 }}>
      <MapContainer
        center={[51.505, -0.09]}
        zoom={13}
        style={{ height: "100%", width: "100%" }}
      >
      <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
      {users.map((u) => (
        <Marker key={u.id} position={[u.lat, u.lng]}>
          <Popup>
            {u.name} – {u.status} <br />
            <button>Send Request</button>
          </Popup>
        </Marker>
      ))}
      </MapContainer>
    </div>
  );
}

export default MapPage;
