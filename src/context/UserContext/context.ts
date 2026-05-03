import { createContext } from 'react';
import type { AppUserRole } from '../../lib/rbac';

export interface UserProfile {
    id?: string;
    username?: string;
    first_name: string;
    last_name: string;
    email?: string;
    phone?: string;
    region_id?: number | null;
    role?: AppUserRole | null;
    avatar_url: string | null;
}

export interface LoginUserPayload {
    id?: string;
    username?: string;
    first_name?: string;
    last_name?: string;
    email?: string;
    phone?: string;
    region_id?: number | null;
    role?: string | null;
    avatar_url?: string | null;
    full_name?: string;
}

export interface UserContextType {
    user: UserProfile | null;
    loading: boolean;
    error: string | null;
    updateUser: (data: Partial<UserProfile>) => void;
    setAuthenticatedUser: (
        payload: LoginUserPayload
    ) => Promise<UserProfile | null>;
    fetchUser: () => Promise<UserProfile | null>;
    clearUser: () => void;
}

export const UserContext = createContext<UserContextType | undefined>(
    undefined
);
