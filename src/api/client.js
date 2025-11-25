import axios from "axios";

const client = axios.create({
  baseURL: process.env.REACT_APP_API_URL || "https://2d660098a49e.ngrok-free.app",
});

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