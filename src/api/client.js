import axios from "axios";

const client = axios.create({
  baseURL: "https://onpark-api.azurewebsites.net", // "https://b9980aa8e066.ngrok-free.app", // || process.env.REACT_APP_API_URL ,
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