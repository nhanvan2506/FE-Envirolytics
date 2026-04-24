import { getUserAvatarInitial } from '../utils/userAvatar';
import apiClient from './apiClient';

// =====================
// Types
// =====================
export interface DailyActivity {
    day: string;
    count: number;
}

export interface UserActivityStats {
    total_events: number;
    login_success: number;
    login_failure: number;
    logout: number;
}

export interface UserActivitySummary {
    daily_activity: DailyActivity[];
    stats: UserActivityStats;
}

export interface UserEngagementSummary {
    participated_activities: number;
    viewed_forecasts: number;
    feedback_count: number;
}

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

const isRecord = (value: unknown): value is Record<string, unknown> => {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
};

const readNumber = (value: unknown): number => {
    return typeof value === 'number' && Number.isFinite(value) ? value : 0;
};

const normalizeDailyActivity = (value: unknown): DailyActivity[] => {
    if (!Array.isArray(value)) {
        return [];
    }

    return value
        .filter(isRecord)
        .map((entry) => ({
            day: typeof entry.day === 'string' ? entry.day : '',
            count: readNumber(entry.count),
        }))
        .filter((entry) => entry.day.length > 0);
};

const normalizeUserActivitySummary = (value: unknown): UserActivitySummary => {
    const payload = isRecord(value) ? value : {};
    const stats = isRecord(payload.stats) ? payload.stats : {};

    return {
        daily_activity: normalizeDailyActivity(payload.daily_activity),
        stats: {
            total_events: readNumber(stats.total_events),
            login_success: readNumber(stats.login_success),
            login_failure: readNumber(stats.login_failure),
            logout: readNumber(stats.logout),
        },
    };
};

const normalizeCampaignParticipationSummary = (value: unknown): number => {
    const payload = isRecord(value) ? value : {};
    return readNumber(payload.participated_activities);
};

const normalizeFeedbackListCount = (value: unknown): number => {
    if (Array.isArray(value)) {
        return value.length;
    }

    const payload = isRecord(value) ? value : {};
    return readNumber(payload.count);
};

const VIEWED_FORECASTS_MOCK_COUNT = 23;

/**
 * Get user activity summary for the authenticated user
 * GET /api/auth/users/me/activity/
 */
export const fetchUserActivity = async (): Promise<UserActivitySummary> => {
    const response = await apiClient.get<unknown>('/auth/users/me/activity/');
    return normalizeUserActivitySummary(response.data);
};

/**
 * Get user engagement summary for settings stat cards.
 * Campaign participation and feedback are real data; viewed forecasts is a temporary mock.
 */
export const fetchUserEngagementSummary =
    async (): Promise<UserEngagementSummary> => {
        const [campaignResponse, feedbackResponse] = await Promise.all([
            apiClient.get<unknown>('/campaign/me/participation-summary/'),
            apiClient.get<unknown>('/feedback/me/', {
                params: { page_size: 1 },
            }),
        ]);

        return {
            participated_activities: normalizeCampaignParticipationSummary(
                campaignResponse.data
            ),
            viewed_forecasts: VIEWED_FORECASTS_MOCK_COUNT,
            feedback_count: normalizeFeedbackListCount(feedbackResponse.data),
        };
    };

/**
 * Get user name and avatar by user ID
 * GET /api/auth/users/<uuid>/name/
 */
export const getUserName = async (
    userId: string
): Promise<UserNameResponse> => {
    const response = await apiClient.get<UserNameResponse>(
        `/auth/users/${userId}/name/`
    );
    return response.data;
};

/**
 * Get user display info (with caching)
 * Returns formatted user info suitable for display
 */
export const getUserDisplayInfo = async (
    userId: string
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
                [userData.first_name, userData.last_name]
                    .filter(Boolean)
                    .join(' ') ||
                userData.email ||
                'Unknown User';

            const displayInfo: UserDisplayInfo = {
                id: userData.id,
                name: fullName,
                email: userData.email,
                avatarUrl: userData.avatar_url,
                avatarInitial: getUserAvatarInitial(fullName),
            };

            // Cache the result
            userCache.set(userId, displayInfo);

            return displayInfo;
        } catch (error) {
            console.error(`Failed to fetch user ${userId}:`, error);

            // Return a fallback for failed requests
            const fallback: UserDisplayInfo = {
                id: userId,
                name: 'Unknown User',
                email: '',
                avatarUrl: null,
                avatarInitial: getUserAvatarInitial('Unknown User'),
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
    userIds: string[]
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
    creatorId?: string
): Promise<UserDisplayInfo> => {
    // If we have a creator ID, try to fetch full info
    if (creatorId) {
        return getUserDisplayInfo(creatorId);
    }

    // Fallback to creator_name if provided
    if (creatorName) {
        return {
            id: '',
            name: creatorName,
            email: '',
            avatarUrl: null,
            avatarInitial: getUserAvatarInitial(creatorName),
        };
    }

    // Default fallback
    return {
        id: '',
        name: 'Unknown',
        email: '',
        avatarUrl: null,
        avatarInitial: getUserAvatarInitial('Unknown'),
    };
};

export default {
    fetchUserActivity,
    fetchUserEngagementSummary,
    getUserName,
    getUserDisplayInfo,
    getUsersDisplayInfo,
    clearUserCache,
    invalidateUserCache,
    getCreatorDisplayInfo,
};
