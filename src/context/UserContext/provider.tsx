import React, { useState, useEffect, type ReactNode } from "react";
import apiClient from "../../services/apiClient";
import { UserContext, type UserProfile } from "./context";

const STORAGE_KEY = "envirolytics_user";

export const UserProvider: React.FC<{ children: ReactNode }> = ({
  children,
}) => {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // ============================================================
  // TOKEN VALIDATION & SYNC STRATEGY
  // ============================================================
  // Problem: If token expires, UserProvider would still show cached user
  // Solution:
  // 1. On app mount: Always validate token with API (not localStorage)
  // 2. During session: Subscribe to apiClient logout events
  // 3. When logout triggered: Clear user state + localStorage
  // Result: User state is always in sync with actual token validity
  // ============================================================

  // Fetch and validate user profile from API
  // Returns user data if token is valid, clears user if token expired (401/403)
  const fetchUser = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await apiClient.get("/auth/users/profile/");
      setUser(response.data as UserProfile);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(response.data));
    } catch (err) {
      // Check if it's a 401 (unauthenticated) - this is normal for first load
      const errorObj = err as Record<string, unknown>;
      const response = errorObj?.response as
        | Record<string, unknown>
        | undefined;
      const status = response?.status as number | undefined;

      if (status === 401 || status === 403) {
        // User is not authenticated - this is expected on first load
        // Don't set error, just leave user as null
        setUser(null);
        localStorage.removeItem(STORAGE_KEY);
      } else {
        // Other errors should be logged
        console.error("Failed to fetch user profile:", err);
        setError("Failed to load user profile");
      }
    } finally {
      setLoading(false);
    }
  };

  // Clear user (for logout)
  const clearUser = () => {
    setUser(null);
    setError(null);
    localStorage.removeItem(STORAGE_KEY);
  };

  // Update user profile in context
  const updateUser = (newData: Partial<UserProfile>) => {
    setUser((prevUser) => {
      if (!prevUser) return null;
      const updated = { ...prevUser, ...newData };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
      return updated;
    });
  };

  // ============================================================
  // EFFECT 1: Initialize user on app mount
  // ============================================================
  // Validate token with API to ensure we never show a logged-in state
  // if the token is actually expired.
  //
  // OLD BEHAVIOR (Bug): Loaded user from localStorage without validation
  // Result: User appeared logged in even if token was expired
  //
  // NEW BEHAVIOR (Fix): Always validate token first
  // Steps:
  // 1. Calls fetchUser() to validate /auth/users/profile/
  // 2. If valid (200): loads user data + caches in localStorage
  // 3. If expired (401): clears user state + removes localStorage
  // 4. Other errors: sets error state but doesn't redirect
  //
  // localStorage is now a CACHE ONLY, not the source of truth
  // ============================================================
  useEffect(() => {
    fetchUser();
  }, []);

  // ============================================================
  // EFFECT 2: Subscribe to logout events from apiClient
  // ============================================================
  // When token expires during the session, apiClient detects it and
  // notifies all subscribers. We listen to that event and clear user state.
  //
  // FLOW:
  // 1. User makes API request while token is expired
  // 2. apiClient catches 401 error
  // 3. Tries to refresh token at /auth/refresh/
  // 4. If refresh fails → calls redirectToLogin()
  // 5. redirectToLogin() calls notifyLogout() before redirecting
  // 6. We receive the event via this listener
  // 7. Call clearUser() to sync UserContext with actual token state
  // 8. User is now logged out in UI before browser redirects
  //
  // This keeps apiClient and UserContext in sync without
  // coupling them directly (event-based architecture)
  // ============================================================
  useEffect(() => {
    const unsubscribe = apiClient.onLogout(() => {
      clearUser();
    });

    // Cleanup subscription on unmount to prevent memory leaks
    return () => {
      unsubscribe();
    };
  }, []);

  const value = {
    user,
    loading,
    error,
    updateUser,
    fetchUser,
    clearUser,
  };

  return <UserContext.Provider value={value}>{children}</UserContext.Provider>;
};
