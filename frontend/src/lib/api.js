import axios from "axios";
const raw = (import.meta.env.VITE_API_URL || "/api").trim().replace(/\/+$/, "");
const client = axios.create({ baseURL: raw.endsWith("/api") ? raw : raw + "/api", timeout: 30000 });
const key = "splitmate_token";
export const token = () => sessionStorage.getItem(key) || localStorage.getItem(key);
export function saveToken(value, remember = true) {
  localStorage.removeItem(key);
  sessionStorage.removeItem(key);
  if (value) (remember ? localStorage : sessionStorage).setItem(key, value);
}
client.interceptors.request.use((config) => {
  // A sleeping host may take around a minute to start. Never replay writes.
  if (config.url?.startsWith("/auth/")) config.timeout = 75000;
  const jwt = token();
  if (jwt) config.headers.Authorization = "Bearer " + jwt;
  return config;
});
client.interceptors.response.use(
  (res) => {
    if (res.headers["content-type"]?.includes("text/html"))
      throw Object.assign(new Error("The API address returned a web page. Check the server URL."), {
        code: "API_URL",
      });
    return res.data?.data ?? res.data;
  },
  (error) => {
    const status = error.response?.status;
    const data = error.response?.data;
    if (
      status === 401 &&
      !["/auth/login", "/auth/signup", "/auth/google", "/auth/reset-password"].includes(
        error.config?.url,
      ) &&
      error.config?.headers?.Authorization === "Bearer " + token()
    ) {
      saveToken(null);
      if (location.pathname.startsWith("/app"))
        location.replace("/login?expired=1&from=" + encodeURIComponent(location.pathname));
    }
    let message = data?.message || "Could not complete your request. Try again.";
    if (!status) {
      if (!navigator.onLine) message = "You’re offline. Reconnect and try again.";
      else if (error.code === "ECONNABORTED" || error.code === "ETIMEDOUT")
        message = "The server took too long to respond. Check your account before trying again.";
      else message = "Can’t reach the SplitMate API. Please try again shortly.";
    } else if (!data?.message && status >= 500) {
      message = "The server is temporarily unavailable. Please try again shortly.";
    }
    throw Object.assign(new Error(message), { status, code: data?.code, email: data?.email });
  },
);
export const api = client;
export const writeKey = () => ({ "Idempotency-Key": crypto.randomUUID() });
