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

  // Fetch user profile from API on mount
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

  // Initialize from localStorage, then fetch from API
  useEffect(() => {
    const storedUser = localStorage.getItem(STORAGE_KEY);
    if (storedUser) {
      try {
        setUser(JSON.parse(storedUser));
        setLoading(false);
      } catch (e) {
        localStorage.removeItem(STORAGE_KEY);
        fetchUser();
      }
    } else {
      fetchUser();
    }
  }, []);

  // Update user profile in context
  const updateUser = (newData: Partial<UserProfile>) => {
    setUser((prevUser) => {
      if (!prevUser) return null;
      const updated = { ...prevUser, ...newData };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
      return updated;
    });
  };

  // Clear user (for logout)
  const clearUser = () => {
    setUser(null);
    setError(null);
    localStorage.removeItem(STORAGE_KEY);
  };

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
