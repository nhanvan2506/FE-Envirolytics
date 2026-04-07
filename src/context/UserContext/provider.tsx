import React, { useEffect, useState, type ReactNode } from 'react';
import { normalizeUserRole } from '../../lib/rbac';
import apiClient from '../../services/apiClient';
import {
    UserContext,
    type LoginUserPayload,
    type UserProfile,
} from './context';

const STORAGE_KEY = 'envirolytics_user';

const getStoredUser = (): UserProfile | null => {
    try {
        const rawUser = localStorage.getItem(STORAGE_KEY);
        if (!rawUser) {
            return null;
        }

        return JSON.parse(rawUser) as UserProfile;
    } catch (error) {
        console.error('Failed to parse cached user:', error);
        localStorage.removeItem(STORAGE_KEY);
        return null;
    }
};

export const UserProvider: React.FC<{ children: ReactNode }> = ({
    children,
}) => {
    const [user, setUser] = useState<UserProfile | null>(() => getStoredUser());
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

    const persistUser = (nextUser: UserProfile | null) => {
        if (!nextUser) {
            localStorage.removeItem(STORAGE_KEY);
            return;
        }

        localStorage.setItem(STORAGE_KEY, JSON.stringify(nextUser));
    };

    const mergeUserProfile = (
        payload: Partial<UserProfile> | LoginUserPayload,
        previousUser?: UserProfile | null
    ): UserProfile => {
        return {
            id: payload.id ?? previousUser?.id,
            username: payload.username ?? previousUser?.username,
            first_name: payload.first_name ?? previousUser?.first_name ?? '',
            last_name: payload.last_name ?? previousUser?.last_name ?? '',
            email: payload.email ?? previousUser?.email,
            phone: payload.phone ?? previousUser?.phone,
            region_id: payload.region_id ?? previousUser?.region_id ?? null,
            role:
                normalizeUserRole(payload.role ?? previousUser?.role ?? null) ??
                previousUser?.role ??
                null,
            avatar_url: payload.avatar_url ?? previousUser?.avatar_url ?? null,
        };
    };

    const setAuthenticatedUser = (payload: LoginUserPayload) => {
        setUser((prevUser) => {
            const nextUser = mergeUserProfile(payload, prevUser);
            persistUser(nextUser);
            return nextUser;
        });
    };

    // Fetch and validate user profile from API
    // Returns user data if token is valid, clears user if token expired (401/403)
    const fetchUser = async (): Promise<UserProfile | null> => {
        try {
            setLoading(true);
            setError(null);
            const response = await apiClient.get('/auth/users/profile/');
            const nextUser = mergeUserProfile(
                response.data as Partial<UserProfile>,
                getStoredUser() ?? user
            );

            setUser(nextUser);
            persistUser(nextUser);
            return nextUser;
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
                persistUser(null);
                return null;
            }

            // Other errors should be logged
            console.error('Failed to fetch user profile:', err);
            setError('Failed to load user profile');
            return null;
        } finally {
            setLoading(false);
        }
    };

    // Clear user (for logout)
    const clearUser = () => {
        setUser(null);
        setError(null);
        persistUser(null);
    };

    // Update user profile in context
    const updateUser = (newData: Partial<UserProfile>) => {
        setUser((prevUser) => {
            if (!prevUser) return null;
            const updated = mergeUserProfile(newData, prevUser);
            persistUser(updated);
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
        setAuthenticatedUser,
        fetchUser,
        clearUser,
    };

    return (
        <UserContext.Provider value={value}>{children}</UserContext.Provider>
    );
};
