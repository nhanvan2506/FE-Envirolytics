import { useContext } from "react";
import { UserContext, type UserContextType } from "./context";

/**
 * Custom hook to access the UserContext
 * Must be used within a UserProvider
 */
export const useUser = (): UserContextType => {
  const context = useContext(UserContext);
  if (!context) {
    throw new Error("useUser must be used within a UserProvider");
  }
  return context;
};
