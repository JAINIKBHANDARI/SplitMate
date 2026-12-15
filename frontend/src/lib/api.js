import axios from "axios";
const raw = (import.meta.env.VITE_API_URL || "/api").replace(/\/$/, "");
const client = axios.create({ baseURL: raw.endsWith("/api") ? raw : raw + "/api", timeout: 30000 });
const key = "splitmate_token";
export const token = () => sessionStorage.getItem(key) || localStorage.getItem(key);
export function saveToken(value, remember = true) {
  localStorage.removeItem(key);
  sessionStorage.removeItem(key);
  if (value) (remember ? localStorage : sessionStorage).setItem(key, value);
}
client.interceptors.request.use((config) => {
  const jwt = token();
  if (jwt) config.headers.Authorization = "Bearer " + jwt;
  return config;
});
client.interceptors.response.use(
  (res) => res.data?.data ?? res.data,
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
    const message =
      data?.message ||
      (status
        ? "Could not complete your request. Try again."
        : "Server unavailable. Check your connection and try again.");
    throw Object.assign(new Error(message), { status, code: data?.code, email: data?.email });
  },
);
export const api = client;
export const writeKey = () => ({ "Idempotency-Key": crypto.randomUUID() });
