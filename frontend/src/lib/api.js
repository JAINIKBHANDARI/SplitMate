import axios from "axios";

const rawBaseUrl = import.meta.env.VITE_API_URL || "/api";
const baseURL = rawBaseUrl.endsWith("/api")
  ? rawBaseUrl
  : `${rawBaseUrl.replace(/\/$/, "")}/api`;

export class ApiError extends Error {
  constructor(message, status, details = []) {
    super(message);
    this.status = status;
    this.details = details;
    this.fieldErrors = Array.isArray(details) ? details : [];
  }
}

export const apiClient = axios.create({
  baseURL,
  withCredentials: true,
  timeout: 15_000,
});


const normalizeError = (error) => {
  if (error instanceof ApiError) return error;
  const response = error.response;
  if (!response)
    return new ApiError("Network error. Check your connection.", 0);
  const message =
    response.data?.message ??
    response.data?.error?.message ??
    "Something went wrong.";
  const details =
    response.data?.errors ??
    response.data?.error?.errors ??
    response.data?.error?.details ??
    [];
  return new ApiError(
    message,
    response.status,
    details,
  );
};

apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem("splitmate_token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => {
    const token = response.data?.token || response.data?.data?.token;
    if (token) {
      localStorage.setItem("splitmate_token", token);
    }
    return response;
  },
  async (error) => {
    const original = error.config;
    const status = error.response?.status;
    const isPublicAuth = [
      "/auth/login",
      "/auth/signup",
      "/auth/forgot-password",
      "/auth/reset-password",
    ].some((path) => original?.url?.includes(path));

    if (status === 401 && !isPublicAuth) {
      localStorage.removeItem("splitmate_token");
      if (
        typeof window !== "undefined" &&
        window.location.pathname.startsWith("/app")
      ) {
        window.location.assign("/login");
      }
    }
    throw normalizeError(error);
  },
);

async function unwrap(promise) {
  try {
    const response = await promise;
    return response.data?.data !== undefined ? response.data.data : response.data;
  } catch (error) {
    throw normalizeError(error);
  }
}

export const api = {
  get: (path, config) => unwrap(apiClient.get(path, config)),
  post: (path, body, config) => unwrap(apiClient.post(path, body, config)),
  patch: (path, body, config) => unwrap(apiClient.patch(path, body, config)),
  delete: (path, config) => unwrap(apiClient.delete(path, config)),
  upload: (path, formData, onUploadProgress) =>
    unwrap(
      apiClient.post(path, formData, {
        headers: { "Content-Type": "multipart/form-data" },
        onUploadProgress,
      }),
    ),
};
