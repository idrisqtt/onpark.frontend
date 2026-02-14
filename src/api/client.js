import axios from "axios";

// When loaded via tunnel (trycloudflare, loca.lt) use same origin → dev server proxy → API
// On localhost use REACT_APP_API_BASE; prod use hosted API
function getBaseURL() {
  if (typeof window !== "undefined") {
    const h = window.location.hostname;
    if (h.endsWith(".trycloudflare.com") || h.endsWith(".loca.lt")) {
      return ""; // same origin, proxy forwards to localhost:5088
    }
  }
  const env = process.env.REACT_APP_API_BASE;
  if (env) return env.replace(/\/$/, "");
  return process.env.NODE_ENV === "development" ? "" : "https://onpark-api.azurewebsites.net";
}
const client = axios.create({ baseURL: getBaseURL() });

client.interceptors.request.use((config) => {
  try {
    const token = localStorage.getItem("onpark_auth_token");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  } catch {
    // ignore
  }
  return config;
});

export default client;