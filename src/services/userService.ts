import apiClient from "./apiClient";

// =====================
// Types
// =====================
export interface UserNameResponse {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  avatar_url: string | null;
}

export interface UserDisplayInfo {
  id: string;
  name: string;
  email: string;
  avatarUrl: string | null;
  avatarInitial: string;
}

// =====================
// Cache for user data (to avoid repeated API calls)
// =====================
const userCache = new Map<string, UserDisplayInfo>();
const pendingRequests = new Map<string, Promise<UserDisplayInfo>>();

// =====================
// User Service
// =====================

/**
 * Get user name and avatar by user ID
 * GET /api/auth/users/<uuid>/name/
 */
export const getUserName = async (userId: string): Promise<UserNameResponse> => {
  const response = await apiClient.get<UserNameResponse>(
    `/auth/users/${userId}/name/`,
  );
  return response.data;
};

/**
 * Get user display info (with caching)
 * Returns formatted user info suitable for display
 */
export const getUserDisplayInfo = async (
  userId: string,
): Promise<UserDisplayInfo> => {
  // Check cache first
  const cached = userCache.get(userId);
  if (cached) {
    return cached;
  }

  // Check if there's already a pending request for this user
  const pending = pendingRequests.get(userId);
  if (pending) {
    return pending;
  }

  // Create new request
  const request = (async () => {
    try {
      const userData = await getUserName(userId);

      const fullName =
        [userData.first_name, userData.last_name].filter(Boolean).join(" ") ||
        userData.email ||
        "Unknown User";

      const displayInfo: UserDisplayInfo = {
        id: userData.id,
        name: fullName,
        email: userData.email,
        avatarUrl: userData.avatar_url,
        avatarInitial: fullName.charAt(0).toUpperCase(),
      };

      // Cache the result
      userCache.set(userId, displayInfo);

      return displayInfo;
    } catch (error) {
      console.error(`Failed to fetch user ${userId}:`, error);

      // Return a fallback for failed requests
      const fallback: UserDisplayInfo = {
        id: userId,
        name: "Unknown User",
        email: "",
        avatarUrl: null,
        avatarInitial: "?",
      };

      return fallback;
    } finally {
      // Remove from pending requests
      pendingRequests.delete(userId);
    }
  })();

  // Store the pending request
  pendingRequests.set(userId, request);

  return request;
};

/**
 * Get multiple users' display info (with caching)
 * Fetches all users in parallel
 */
export const getUsersDisplayInfo = async (
  userIds: string[],
): Promise<Map<string, UserDisplayInfo>> => {
  const uniqueIds = [...new Set(userIds)];
  const results = new Map<string, UserDisplayInfo>();

  // Fetch all users in parallel
  const promises = uniqueIds.map(async (userId) => {
    const info = await getUserDisplayInfo(userId);
    results.set(userId, info);
  });

  await Promise.all(promises);

  return results;
};

/**
 * Clear user cache (useful when user data might have changed)
 */
export const clearUserCache = (): void => {
  userCache.clear();
};

/**
 * Remove a specific user from cache
 */
export const invalidateUserCache = (userId: string): void => {
  userCache.delete(userId);
};

/**
 * Get display name from creator_name or user_id
 * Falls back to creator_name if available, otherwise fetches from API
 */
export const getCreatorDisplayInfo = async (
  creatorName?: string,
  creatorId?: string,
): Promise<UserDisplayInfo> => {
  // If we have a creator ID, try to fetch full info
  if (creatorId) {
    return getUserDisplayInfo(creatorId);
  }

  // Fallback to creator_name if provided
  if (creatorName) {
    return {
      id: "",
      name: creatorName,
      email: "",
      avatarUrl: null,
      avatarInitial: creatorName.charAt(0).toUpperCase(),
    };
  }

  // Default fallback
  return {
    id: "",
    name: "Unknown",
    email: "",
    avatarUrl: null,
    avatarInitial: "?",
  };
};

export default {
  getUserName,
  getUserDisplayInfo,
  getUsersDisplayInfo,
  clearUserCache,
  invalidateUserCache,
  getCreatorDisplayInfo,
};
