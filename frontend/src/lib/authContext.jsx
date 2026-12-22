import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { useNavigate } from "react-router-dom";
import apiClient, {
  clearSessionTokens,
  getAccessToken,
  getRefreshToken,
  onAuthExpired,
  setSessionTokens,
} from "./apiClient";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  const refreshUser = useCallback(async () => {
    const accessToken = getAccessToken();
    const refreshToken = getRefreshToken();

    if (!accessToken && !refreshToken) {
      setUser(null);
      setProfile(null);
      setLoading(false);
      return null;
    }

    try {
      const { data } = await apiClient.get("/auth/me");
      setUser(data.user || null);
      setProfile(data.profile ?? null);
      return data;
    } catch {
      clearSessionTokens();
      setUser(null);
      setProfile(null);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  useEffect(() => {
    const unsubscribe = onAuthExpired(() => {
      setUser(null);
      setProfile(null);
      setLoading(false);
      navigate("/login", { replace: true });
    });
    return unsubscribe;
  }, [navigate]);

  const login = useCallback(async ({ email, password }) => {
    const { data } = await apiClient.post("/auth/login", {
      email,
      password,
    });

    setSessionTokens({
      accessToken: data.accessToken,
      refreshToken: data.refreshToken,
    });
    setUser(data.user || null);
    setProfile(data.profile ?? null);

    return data;
  }, []);

  const register = useCallback(async ({ name, email, password, role, companyName }) => {
    if (role !== "student" && role !== "industry") {
      throw new Error("Invalid registration role.");
    }

    const payload = {
      name,
      email,
      password,
      role,
      ...(role === "industry" && companyName ? { companyName } : {}),
    };

    const { data } = await apiClient.post("/auth/register", payload);

    if (data.accessToken) {
      setSessionTokens({
        accessToken: data.accessToken,
        refreshToken: data.refreshToken,
      });
      setUser(data.user || null);
      setProfile(data.profile ?? null);
    }

    return data;
  }, []);

  const logout = useCallback(async () => {
    const refreshToken = getRefreshToken();
    try {
      if (getAccessToken()) {
        await apiClient.post("/auth/logout", refreshToken ? { refreshToken } : {});
      }
    } catch {
      // Clear local session regardless of server response
    } finally {
      clearSessionTokens();
      setUser(null);
      setProfile(null);
    }
  }, []);

  const logoutAll = useCallback(async () => {
    try {
      if (getAccessToken()) {
        await apiClient.post("/auth/logout-all", {});
      }
    } catch {
      // Clear local session regardless of server response
    } finally {
      clearSessionTokens();
      setUser(null);
      setProfile(null);
    }
  }, []);

  const value = useMemo(
    () => ({
      user,
      profile,
      loading,
      isAuthenticated: Boolean(user),
      login,
      register,
      logout,
      logoutAll,
      refreshUser,
    }),
    [user, profile, loading, login, register, logout, logoutAll, refreshUser]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return ctx;
}
