import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { authApi } from '../api/authApi.js';
import {
  performRefresh,
  registerAuthExpiredHandler,
  setAccessToken,
} from '../api/client.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const clearAuth = useCallback(() => {
    setAccessToken(null);
    setUser(null);
  }, []);

  useEffect(() => {
    registerAuthExpiredHandler(clearAuth);

    let active = true;
    async function restoreSession() {
      try {
        const refreshed = await performRefresh();
        if (!active) return;
        setUser(refreshed.user);
      } catch {
        if (!active) return;
        clearAuth();
      } finally {
        if (active) setLoading(false);
      }
    }

    restoreSession();
    return () => {
      active = false;
    };
  }, [clearAuth]);

  const setAuthenticatedSession = useCallback(({ user: nextUser, accessToken }) => {
    setAccessToken(accessToken);
    setUser(nextUser);
  }, []);

  const refreshUserProfile = useCallback(async () => {
    const data = await authApi.me();
    setUser(data.user);
    return data.user;
  }, []);

  const logout = useCallback(async () => {
    try {
      await authApi.logout();
    } catch {
      // Clear local memory even if session already expired
    } finally {
      clearAuth();
    }
  }, [clearAuth]);

  const value = {
    user,
    isAuthenticated: Boolean(user),
    loading,
    setUser,
    setAuthenticatedSession,
    refreshUserProfile,
    logout,
    clearAuth,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return ctx;
}
