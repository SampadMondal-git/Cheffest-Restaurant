import React, { createContext, useCallback, useEffect, useRef, useState } from "react";
import {
  login as apiLogin,
  signup as apiSignup,
  logout as apiLogout,
} from "../../api/authService";
import { getUserDetailsByToken } from "../../api/manageUser";
import Loader from "../../components/global/loader";

export type User = {
  id: string;
  _id?: string;
  name: string;
  email: string;
  phone: string;
  role: string;
  position?: string;
  [key: string]: unknown;
};

type AuthContextType = {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  loading: boolean;
  updateUser: (updates: Partial<User>) => void;
  login: (identifier: string, password: string, rememberMe?: boolean) => Promise<void>;
  signup: (
    name: string,
    phone: string,
    email: string,
    password: string,
    confirmPassword: string,
  ) => Promise<void>;
  logout: () => Promise<void>;
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const clearAuthStorage = () => {
  localStorage.removeItem("token");
  localStorage.removeItem("user");
  sessionStorage.removeItem("token");
  sessionStorage.removeItem("user");
};

const storeAuth = (authToken: string, authUser: User) => {
  clearAuthStorage();
  localStorage.setItem("token", authToken);
  localStorage.setItem("user", JSON.stringify(authUser));
};

const getTokenExpiration = (token: string): number | null => {
  try {
    const payload = token.split(".")[1];
    if (!payload) return null;
    const normalized = payload.replace(/-/g, "+").replace(/_/g, "/");
    const padded = normalized.padEnd(normalized.length + ((4 - (normalized.length % 4)) % 4), "=");
    const decoded = atob(padded);
    const parsed = JSON.parse(decoded);
    return parsed.exp ? parsed.exp * 1000 : null;
  } catch (err) {
    console.error("Invalid token format", err);
    return null;
  }
};

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(() => {
    try {
      return Boolean(localStorage.getItem("token") || sessionStorage.getItem("token"));
    } catch {
      return false;
    }
  });
  const logoutTimerRef = useRef<number | null>(null);

  const clearLogoutTimer = useCallback(() => {
    if (logoutTimerRef.current !== null) {
      window.clearTimeout(logoutTimerRef.current);
      logoutTimerRef.current = null;
    }
  }, []);

  const clearAuth = useCallback(() => {
    setToken(null);
    setUser(null);
    clearAuthStorage();
    clearLogoutTimer();
  }, [clearLogoutTimer]);

  const updateUser = useCallback((updates: Partial<User>) => {
    setUser((currentUser) => {
      if (!currentUser) return currentUser;
      return { ...currentUser, ...updates };
    });
  }, []);

  useEffect(() => {
    if (!user) return;

    const storage = localStorage.getItem("token") ? localStorage : sessionStorage;
    storage.setItem("user", JSON.stringify(user));
  }, [user]);

  const clearServerSession = useCallback(async () => {
    try {
      await apiLogout();
    } catch (err) {
      console.error("Automatic logout error", err);
    }
  }, []);

  const expireAuth = useCallback(() => {
    clearAuth();
    void clearServerSession();
  }, [clearAuth, clearServerSession]);

  const scheduleAutoLogout = useCallback((authToken: string) => {
    clearLogoutTimer();
    const expiration = getTokenExpiration(authToken);
    if (!expiration) return;

    const scheduleNextCheck = () => {
      const remaining = expiration - Date.now();
      if (remaining <= 0) {
        expireAuth();
        return;
      }

      // setTimeout overflows for delays longer than roughly 24.8 days.
      const maxTimeoutDelay = 2_147_000_000;
      logoutTimerRef.current = window.setTimeout(scheduleNextCheck, Math.min(remaining, maxTimeoutDelay));
    };

    scheduleNextCheck();
  }, [clearLogoutTimer, expireAuth]);

  useEffect(() => {
    const restoreAuth = async () => {
      const storedToken = localStorage.getItem("token") || sessionStorage.getItem("token");
      const storedUser = localStorage.getItem("user") || sessionStorage.getItem("user");

      if (!storedToken) {
        setLoading(false);
        return;
      }

      let parsedUser: User | null = null;
      if (storedUser) {
        try {
          parsedUser = JSON.parse(storedUser);
        } catch (err) {
          console.error("Failed to parse stored user", err);
          clearAuthStorage();
        }
      }

      if (parsedUser) {
        try {
          await getUserDetailsByToken(storedToken);
          setToken(storedToken);
          setUser(parsedUser);
          scheduleAutoLogout(storedToken);
        } catch (err) {
          console.error("Stored token is invalid", err);
          clearAuth();
          await clearServerSession();
        }
      } else {
        try {
          const response = await getUserDetailsByToken(storedToken);
          setToken(storedToken);
          setUser({
            ...response.data,
            id: response.data.id ?? response.data._id,
          });
          scheduleAutoLogout(storedToken);
        } catch (err) {
          console.error("Failed to restore auth from token", err);
          clearAuth();
          await clearServerSession();
        }
      }

      setLoading(false);
    };

    restoreAuth();
    return () => {
      clearLogoutTimer();
    };
  }, [clearAuth, clearLogoutTimer, clearServerSession, scheduleAutoLogout]);

  const doLogin = async (identifier: string, password: string, rememberMe = false) => {
    setLoading(true);
    try {
      const res = await apiLogin(identifier, password, rememberMe);
      setToken(res.token);
      setUser(res.data);
      storeAuth(res.token, res.data);
      scheduleAutoLogout(res.token);
    } finally {
      setLoading(false);
    }
  };

  const doSignup = async (
    name: string,
    phone: string,
    email: string,
    password: string,
    confirmPassword: string,
  ) => {
    setLoading(true);
    try {
      const res = await apiSignup(name, phone, email, password, confirmPassword);
      setToken(res.token);
      setUser(res.data);
      storeAuth(res.token, res.data);
      scheduleAutoLogout(res.token);
    } finally {
      setLoading(false);
    }
  };

  const doLogout = async () => {
    setLoading(true);
    try {
      await apiLogout();
    } catch (err) {
      console.error("Logout error", err);
    }
    clearAuth();
    setLoading(false);
  };

  const value: AuthContextType = {
    user,
    token,
    isAuthenticated: Boolean(token && user),
    loading,
    updateUser,
    login: doLogin,
    signup: doSignup,
    logout: doLogout,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
      {loading && <Loader fullPage message="Preparing your experience..." />}
    </AuthContext.Provider>
  );
};

export default AuthContext;
