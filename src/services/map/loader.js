// Google Maps JS API loader helper

export function loadGoogleMaps() {
  return new Promise((resolve, reject) => {
    if (window.google && window.google.maps) {
      resolve(window.google.maps);
      return;
    }
    const existing = document.querySelector('script[data-role="google-maps-api"]');
    if (existing) {
      if (window.google && window.google.maps) {
        resolve(window.google.maps);
      } else {
        existing.addEventListener("load", () => resolve(window.google.maps));
        existing.addEventListener("error", reject);
      }
      return;
    }

    const apiKey = process.env.REACT_APP_GOOGLE_MAPS_API_KEY || "";
    if (!apiKey) {
      reject(new Error("REACT_APP_GOOGLE_MAPS_API_KEY is not set. Add it to .env"));
      return;
    }
    const script = document.createElement("script");
    script.type = "text/javascript";
    script.async = true;
    script.defer = true;
    script.dataset.role = "google-maps-api";
    const base = "https://maps.googleapis.com/maps/api/js";
    script.src = `${base}?key=${apiKey}&loading=async`;
    script.onload = () => resolve(window.google.maps);
    script.onerror = (e) => reject(e);
    document.head.appendChild(script);
  });
}

