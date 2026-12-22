import axios from "axios";

const API_BASE_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5000/api";

const ACCESS_TOKEN_KEY = "prashikshan_access_token";
const REFRESH_TOKEN_KEY = "prashikshan_refresh_token";

const AUTH_NO_REFRESH_PATHS = [
  "/auth/login",
  "/auth/register",
  "/auth/refresh",
  "/auth/forgot-password",
  "/auth/reset-password",
];

let refreshPromise = null;
const authExpiredListeners = new Set();

export function getAccessToken() {
  try {
    return sessionStorage.getItem(ACCESS_TOKEN_KEY);
  } catch {
    return null;
  }
}

export function getRefreshToken() {
  try {
    return sessionStorage.getItem(REFRESH_TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setSessionTokens({ accessToken, refreshToken }) {
  try {
    if (accessToken) {
      sessionStorage.setItem(ACCESS_TOKEN_KEY, accessToken);
    }
    if (refreshToken) {
      sessionStorage.setItem(REFRESH_TOKEN_KEY, refreshToken);
    }
  } catch {
    // Ignore storage failures in restricted browser modes
  }
}

export function clearSessionTokens() {
  try {
    sessionStorage.removeItem(ACCESS_TOKEN_KEY);
    sessionStorage.removeItem(REFRESH_TOKEN_KEY);
    localStorage.removeItem("token");
  } catch {
    // Ignore storage failures in restricted browser modes
  }
}

export function onAuthExpired(listener) {
  authExpiredListeners.add(listener);
  return () => {
    authExpiredListeners.delete(listener);
  };
}

function notifyAuthExpired() {
  clearSessionTokens();
  if (authExpiredListeners.size > 0) {
    authExpiredListeners.forEach((listener) => {
      try {
        listener();
      } catch {
        // Ignore listener errors
      }
    });
    return;
  }
  if (typeof window !== "undefined" && window.location.pathname !== "/login") {
    window.location.assign("/login");
  }
}

export function extractApiError(err) {
  if (!err) {
    return {
      code: "UNKNOWN_ERROR",
      message: "An unexpected error occurred.",
    };
  }

  const data = err.response?.data;

  if (data && typeof data === "object") {
    if (data.error && typeof data.error === "object") {
      return {
        code: data.error.code || "API_ERROR",
        message: data.error.message || "Request failed.",
        ...(Array.isArray(data.error.details)
          ? { details: data.error.details }
          : {}),
      };
    }

    if (typeof data.message === "string" || typeof data.msg === "string" || typeof data.error === "string") {
      return {
        code: data.code || "API_ERROR",
        message: data.message || data.msg || data.error,
        ...(Array.isArray(data.details) ? { details: data.details } : {}),
      };
    }
  }

  if (err.request && !err.response) {
    return {
      code: "NETWORK_ERROR",
      message: "Unable to reach the server. Please check your connection and try again.",
    };
  }

  return {
    code: err.code || "REQUEST_ERROR",
    message: err.message || "Something went wrong. Please try again.",
  };
}

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

apiClient.interceptors.request.use((config) => {
  const token = getAccessToken();
  if (token && !config.headers.Authorization) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  if (typeof FormData !== "undefined" && config.data instanceof FormData && config.headers) {
    delete config.headers["Content-Type"];
  }
  return config;
});

function isNoRefreshUrl(url = "") {
  return AUTH_NO_REFRESH_PATHS.some((path) => url.includes(path));
}

async function performSingleFlightRefresh() {
  const currentRefreshToken = getRefreshToken();
  if (!currentRefreshToken) {
    throw new Error("Missing refresh token");
  }

  if (!refreshPromise) {
    refreshPromise = axios
      .post(
        `${API_BASE_URL}/auth/refresh`,
        { refreshToken: currentRefreshToken },
        {
          headers: { "Content-Type": "application/json" },
        }
      )
      .then((response) => {
        const { accessToken, refreshToken } = response.data || {};
        if (!accessToken) {
          throw new Error("Refresh response missing accessToken");
        }
        setSessionTokens({
          accessToken,
          refreshToken: refreshToken || currentRefreshToken,
        });
        return accessToken;
      })
      .finally(() => {
        refreshPromise = null;
      });
  }

  return refreshPromise;
}

apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    const status = error.response?.status;

    if (
      status !== 401 ||
      !originalRequest ||
      originalRequest._retry ||
      isNoRefreshUrl(originalRequest.url)
    ) {
      return Promise.reject(error);
    }

    originalRequest._retry = true;

    try {
      const nextAccessToken = await performSingleFlightRefresh();
      originalRequest.headers = originalRequest.headers || {};
      originalRequest.headers.Authorization = `Bearer ${nextAccessToken}`;
      return apiClient(originalRequest);
    } catch (refreshError) {
      notifyAuthExpired();
      return Promise.reject(refreshError);
    }
  }
);

export default apiClient;
