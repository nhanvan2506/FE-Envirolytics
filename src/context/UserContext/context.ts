import { createContext, type ReactNode } from "react";

export interface UserProfile {
  id?: number;
  first_name: string;
  last_name: string;
  email?: string;
  phone?: string;
  region_id?: number | null;
  avatar_url: string | null;
}

export interface UserContextType {
  user: UserProfile | null;
  loading: boolean;
  error: string | null;
  updateUser: (data: Partial<UserProfile>) => void;
  fetchUser: () => Promise<void>;
  clearUser: () => void;
}

export const UserContext = createContext<UserContextType | undefined>(
  undefined,
);
