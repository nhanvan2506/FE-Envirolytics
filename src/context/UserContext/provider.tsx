import React, {
    useCallback,
    useEffect,
    useRef,
    useState,
    type ReactNode,
} from 'react';
import { normalizeUserRole } from '../../lib/rbac';
import apiClient from '../../services/apiClient';
import {
    UserContext,
    type LoginUserPayload,
    type UserProfile,
} from './context';

const STORAGE_KEY = 'envirolytics_user';
const PROFILE_ENDPOINT = '/auth/users/me/profile/';

const clearStoredUser = (): void => {
    localStorage.removeItem(STORAGE_KEY);
};

const getStoredUser = (): UserProfile | null => {
    clearStoredUser();
    return null;
};

export const UserProvider: React.FC<{ children: ReactNode }> = ({
    children,
}) => {
    const [user, setUser] = useState<UserProfile | null>(() => getStoredUser());
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const userRef = useRef<UserProfile | null>(user);
    const profileRequestRef = useRef<Promise<UserProfile | null> | null>(null);
    const profileRequestVersionRef = useRef(0);
    const hasFetchedProfileRef = useRef(false);

    // ============================================================
    // TOKEN VALIDATION & SYNC STRATEGY
    // ============================================================
    // Problem: If token expires, UserProvider would still show cached user.
    // Solution:
    // 1. On app mount: Always validate token with API.
    // 2. During session: Subscribe to apiClient logout events.
    // 3. Keep user data in React memory only, never in cookies or storage.
    // Result: User state is always in sync with actual token validity.
    // ============================================================

    const persistUser = useCallback((nextUser: UserProfile | null) => {
        void nextUser;
        clearStoredUser();
    }, []);

    const invalidateProfileRequest = useCallback(() => {
        profileRequestVersionRef.current += 1;
        profileRequestRef.current = null;
    }, []);

    const mergeUserProfile = useCallback(
        (
            payload: Partial<UserProfile> | LoginUserPayload,
            previousUser?: UserProfile | null
        ): UserProfile => {
            return {
                id: payload.id ?? previousUser?.id,
                username: payload.username ?? previousUser?.username,
                first_name:
                    payload.first_name ?? previousUser?.first_name ?? '',
                last_name: payload.last_name ?? previousUser?.last_name ?? '',
                email: payload.email ?? previousUser?.email,
                phone: payload.phone ?? previousUser?.phone,
                region_id: payload.region_id ?? previousUser?.region_id ?? null,
                role:
                    normalizeUserRole(
                        payload.role ?? previousUser?.role ?? null
                    ) ??
                    previousUser?.role ??
                    null,
                avatar_url:
                    payload.avatar_url ?? previousUser?.avatar_url ?? null,
            };
        },
        []
    );

    // Fetch and validate user profile from API
    // Returns user data if token is valid, clears user if token expired (401/403)
    const fetchUser = useCallback(async (): Promise<UserProfile | null> => {
        if (profileRequestRef.current) {
            return profileRequestRef.current;
        }

        if (hasFetchedProfileRef.current) {
            return userRef.current;
        }

        setLoading(true);
        setError(null);

        const requestVersion = profileRequestVersionRef.current;
        const request = apiClient
            .get<Partial<UserProfile>>(PROFILE_ENDPOINT, {
                suppressAuthRedirect: true,
            })
            .then((response) => {
                const nextUser = mergeUserProfile(
                    response.data,
                    userRef.current
                );

                if (requestVersion !== profileRequestVersionRef.current) {
                    return userRef.current;
                }

                userRef.current = nextUser;
                hasFetchedProfileRef.current = true;
                setUser(nextUser);
                persistUser(nextUser);
                return nextUser;
            })
            .catch((err: unknown) => {
                const errorObj = err as Record<string, unknown>;
                const response = errorObj.response as
                    | Record<string, unknown>
                    | undefined;
                const status = response?.status as number | undefined;

                if (requestVersion !== profileRequestVersionRef.current) {
                    return userRef.current;
                }

                if (status === 401 || status === 403) {
                    userRef.current = null;
                    hasFetchedProfileRef.current = true;
                    setUser(null);
                    persistUser(null);
                    return null;
                }

                console.error('Failed to fetch user profile:', err);
                hasFetchedProfileRef.current = false;
                setError('Failed to load user profile');
                return null;
            })
            .finally(() => {
                if (profileRequestRef.current === request) {
                    profileRequestRef.current = null;
                }

                if (requestVersion === profileRequestVersionRef.current) {
                    setLoading(false);
                }
            });

        profileRequestRef.current = request;
        return request;
    }, [mergeUserProfile, persistUser]);

    const setAuthenticatedUser = useCallback(
        async (payload: LoginUserPayload): Promise<UserProfile | null> => {
            invalidateProfileRequest();
            hasFetchedProfileRef.current = false;
            setError(null);

            const nextUser = mergeUserProfile(payload, userRef.current);
            userRef.current = nextUser;
            persistUser(nextUser);
            setUser(nextUser);

            return fetchUser();
        },
        [fetchUser, invalidateProfileRequest, mergeUserProfile, persistUser]
    );

    // Clear user (for logout)
    const clearUser = useCallback(() => {
        invalidateProfileRequest();
        userRef.current = null;
        hasFetchedProfileRef.current = true;
        setUser(null);
        setLoading(false);
        setError(null);
        persistUser(null);
    }, [invalidateProfileRequest, persistUser]);

    // Update user profile in context
    const updateUser = useCallback(
        (newData: Partial<UserProfile>) => {
            if (!userRef.current) {
                return;
            }

            invalidateProfileRequest();
            const updated = mergeUserProfile(newData, userRef.current);
            userRef.current = updated;
            hasFetchedProfileRef.current = true;
            persistUser(updated);
            setUser(updated);
        },
        [invalidateProfileRequest, mergeUserProfile, persistUser]
    );

    // ============================================================
    // EFFECT 1: Initialize user on app mount
    // ============================================================
    // Validate token with API to ensure we never show a logged-in state
    // if the token is actually expired.
    //
    // OLD BEHAVIOR (Bug): Loaded user from localStorage without validation.
    // Result: User appeared logged in even if token was expired.
    //
    // NEW BEHAVIOR (Fix): Always validate token first.
    // Steps:
    // 1. Calls fetchUser() to validate /auth/users/me/profile/.
    // 2. If valid (200): loads user data into React memory only.
    // 3. If expired (401): clears user state and removes legacy storage.
    // 4. Other errors: sets error state but doesn't redirect.
    // ============================================================
    useEffect(() => {
        const profileFetchTimer = window.setTimeout(() => {
            // Initial profile validation intentionally runs after mount.

            void fetchUser();
        }, 0);

        return () => {
            window.clearTimeout(profileFetchTimer);
        };
    }, [fetchUser]);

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
    }, [clearUser]);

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
