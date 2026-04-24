import { normalizeUserRole } from '../lib/rbac';
import apiClient from './apiClient';

export interface AdminUsersSummaryIssue {
    code: string;
    message: string;
}

export interface AdminUsersSummaryTotals {
    total_users: number | null;
    active_users: number | null;
    inactive_users: number | null;
    suspended_users: number | null;
    locked_users: number | null;
}

export interface AdminUsersSummaryRoleCounts {
    admin: number | null;
    local_government: number | null;
    civilian: number | null;
}

export interface AdminUsersRecentUsersWindow {
    window: string;
    started_at: string | null;
    ended_at: string | null;
    count: number | null;
}

export interface AdminUsersSummaryResponse {
    status: string;
    source: string;
    totals: AdminUsersSummaryTotals;
    counts_by_role: AdminUsersSummaryRoleCounts;
    recently_created_users: AdminUsersRecentUsersWindow;
    issues: {
        errors: AdminUsersSummaryIssue[];
        warnings: AdminUsersSummaryIssue[];
    };
    generated_at: string | null;
    stale_after: string | null;
    partial_data: boolean;
    unavailable_dependencies: string[];
}

export interface AdminUserRecord {
    id: string;
    username: string;
    email: string;
    first_name: string;
    last_name: string;
    full_name: string;
    phone: string;
    region_id: number | null;
    role: string;
    status: string;
    avatar_url: string | null;
    created_at: string | null;
    updated_at: string | null;
}

export interface AdminUserCreatePayload extends Record<string, unknown> {
    username: string;
    password: string;
    email: string;
    first_name: string;
    last_name: string;
    phone: string;
    agency?: string;
    region_id: number;
    role?: string;
    status?: string;
}

export interface AdminUserUpdatePayload extends Record<string, unknown> {
    first_name?: string;
    last_name?: string;
    phone?: string;
    agency?: string;
    region_id?: number;
    role?: string;
    status?: string;
}

const ADMIN_USERS_SUMMARY_ENDPOINT = '/auth/admin/users/summary/';
const ADMIN_USERS_ENDPOINT = '/auth/users/';

const createDefaultTotals = (): AdminUsersSummaryTotals => ({
    total_users: null,
    active_users: null,
    inactive_users: null,
    suspended_users: null,
    locked_users: null,
});

const createDefaultRoleCounts = (): AdminUsersSummaryRoleCounts => ({
    admin: null,
    local_government: null,
    civilian: null,
});

const createDefaultRecentUsersWindow = (): AdminUsersRecentUsersWindow => ({
    window: '7d',
    started_at: null,
    ended_at: null,
    count: null,
});

const isRecord = (value: unknown): value is Record<string, unknown> => {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
};

const hasField = (
    value: Record<string, unknown>,
    fieldName: string
): boolean => {
    return Object.prototype.hasOwnProperty.call(value, fieldName);
};

const readNumber = (value: unknown): number | null => {
    if (typeof value === 'number' && Number.isFinite(value)) {
        return value;
    }

    if (typeof value === 'string' && value.trim().length > 0) {
        const parsedValue = Number(value);
        return Number.isFinite(parsedValue) ? parsedValue : null;
    }

    return null;
};

const readString = (value: unknown): string | null => {
    return typeof value === 'string' && value.length > 0 ? value : null;
};

const normalizeAdminUserRole = (value: unknown): string => {
    const resolvedRole = readString(value);
    return normalizeUserRole(resolvedRole) ?? resolvedRole ?? 'unknown';
};

const normalizeAdminUserStatus = (value: unknown): string => {
    const resolvedStatus = readString(value);

    if (!resolvedStatus) {
        return 'unknown';
    }

    return resolvedStatus
        .trim()
        .toLowerCase()
        .replace(/[\s-]+/g, '_');
};

const readBoolean = (value: unknown): boolean | null => {
    return typeof value === 'boolean' ? value : null;
};

const readStringArray = (value: unknown): string[] => {
    if (!Array.isArray(value)) {
        return [];
    }

    return value.filter((entry): entry is string => typeof entry === 'string');
};

const getResponseData = (value: unknown): Record<string, unknown> => {
    if (!isRecord(value)) {
        return {};
    }

    return isRecord(value.data) ? value.data : value;
};

const getUserCollection = (value: unknown): unknown[] => {
    if (Array.isArray(value)) {
        return value;
    }

    if (!isRecord(value)) {
        return [];
    }

    if (Array.isArray(value.data)) {
        return value.data;
    }

    const payload = getResponseData(value);

    if (Array.isArray(payload.results)) {
        return payload.results;
    }

    if (Array.isArray(payload.users)) {
        return payload.users;
    }

    if (Array.isArray(payload.items)) {
        return payload.items;
    }

    return [];
};

const normalizeIssue = (value: unknown): AdminUsersSummaryIssue | null => {
    if (!isRecord(value)) {
        return null;
    }

    return {
        code: typeof value.code === 'string' ? value.code : 'unknown_issue',
        message:
            typeof value.message === 'string'
                ? value.message
                : 'No details available.',
    };
};

const normalizeIssues = (value: unknown): AdminUsersSummaryIssue[] => {
    if (!Array.isArray(value)) {
        return [];
    }

    return value
        .map((issue) => normalizeIssue(issue))
        .filter((issue): issue is AdminUsersSummaryIssue => issue !== null);
};

const normalizeTotals = (value: unknown): AdminUsersSummaryTotals => {
    if (!isRecord(value)) {
        return createDefaultTotals();
    }

    return {
        total_users: readNumber(value.total_users),
        active_users: readNumber(value.active_users),
        inactive_users: readNumber(value.inactive_users),
        suspended_users: readNumber(value.suspended_users),
        locked_users: readNumber(value.locked_users),
    };
};

const normalizeRoleCounts = (value: unknown): AdminUsersSummaryRoleCounts => {
    if (!isRecord(value)) {
        return createDefaultRoleCounts();
    }

    return {
        admin: readNumber(value.admin),
        local_government: readNumber(value.local_government),
        civilian: readNumber(value.civilian),
    };
};

const normalizeRecentUsersWindow = (
    value: unknown
): AdminUsersRecentUsersWindow => {
    if (!isRecord(value)) {
        return createDefaultRecentUsersWindow();
    }

    return {
        window: typeof value.window === 'string' ? value.window : '7d',
        started_at: readString(value.started_at),
        ended_at: readString(value.ended_at),
        count: readNumber(value.count),
    };
};

const buildFullName = (
    firstName: string,
    lastName: string,
    username: string
): string => {
    const resolvedFullName = [firstName, lastName]
        .filter(Boolean)
        .join(' ')
        .trim();
    return resolvedFullName || username;
};

const normalizeUser = (value: unknown): AdminUserRecord | null => {
    if (!isRecord(value) || typeof value.id !== 'string') {
        return null;
    }

    const firstName = readString(value.first_name) ?? '';
    const lastName = readString(value.last_name) ?? '';
    const username = readString(value.username) ?? value.id;

    return {
        id: value.id,
        username,
        email: readString(value.email) ?? '',
        first_name: firstName,
        last_name: lastName,
        full_name: buildFullName(firstName, lastName, username),
        phone: readString(value.phone) ?? '',
        region_id: readNumber(value.region_id),
        role: normalizeAdminUserRole(value.role),
        status: normalizeAdminUserStatus(value.status),
        avatar_url: readString(value.avatar_url),
        created_at: readString(value.created_at),
        updated_at: readString(value.updated_at),
    };
};

const normalizeUserResponse = (value: unknown): AdminUserRecord => {
    const normalizedUser = normalizeUser(getResponseData(value));

    if (!normalizedUser) {
        throw new Error('The user response payload is invalid.');
    }

    return normalizedUser;
};

const normalizeUserUpdateResponse = (
    value: unknown
): Partial<AdminUserRecord> => {
    const payload = getResponseData(value);
    const normalizedUser = normalizeUser(payload);

    if (normalizedUser) {
        return normalizedUser;
    }

    const partialUser: Partial<AdminUserRecord> = {};

    if (hasField(payload, 'id') && typeof payload.id === 'string') {
        partialUser.id = payload.id;
    }

    if (hasField(payload, 'username')) {
        const username = readString(payload.username);
        if (username) {
            partialUser.username = username;
        }
    }

    if (hasField(payload, 'email')) {
        const email = readString(payload.email);
        if (email) {
            partialUser.email = email;
        }
    }

    if (hasField(payload, 'first_name')) {
        partialUser.first_name = readString(payload.first_name) ?? '';
    }

    if (hasField(payload, 'last_name')) {
        partialUser.last_name = readString(payload.last_name) ?? '';
    }

    if (hasField(payload, 'phone')) {
        partialUser.phone = readString(payload.phone) ?? '';
    }

    if (hasField(payload, 'region_id')) {
        partialUser.region_id = readNumber(payload.region_id);
    }

    if (hasField(payload, 'role')) {
        partialUser.role = normalizeAdminUserRole(payload.role);
    }

    if (hasField(payload, 'status')) {
        partialUser.status = normalizeAdminUserStatus(payload.status);
    }

    if (hasField(payload, 'avatar_url')) {
        partialUser.avatar_url = readString(payload.avatar_url);
    }

    if (hasField(payload, 'created_at')) {
        partialUser.created_at = readString(payload.created_at);
    }

    if (hasField(payload, 'updated_at')) {
        partialUser.updated_at = readString(payload.updated_at);
    }

    return partialUser;
};

export const fetchAdminUsersSummary =
    async (): Promise<AdminUsersSummaryResponse> => {
        const response = await apiClient.get<unknown>(
            ADMIN_USERS_SUMMARY_ENDPOINT
        );
        const envelope = isRecord(response.data) ? response.data : {};
        const payload = getResponseData(response.data);
        const issues = isRecord(payload.issues) ? payload.issues : {};
        const errors = normalizeIssues(issues.errors);

        return {
            status:
                typeof envelope.status === 'string'
                    ? envelope.status
                    : typeof payload.status === 'string'
                      ? payload.status
                      : 'unknown',
            source:
                typeof payload.source === 'string'
                    ? payload.source
                    : 'unavailable',
            totals: normalizeTotals(payload.totals),
            counts_by_role: normalizeRoleCounts(payload.counts_by_role),
            recently_created_users: normalizeRecentUsersWindow(
                payload.recently_created_users
            ),
            issues: {
                errors,
                warnings: normalizeIssues(issues.warnings),
            },
            generated_at:
                readString(envelope.generated_at) ??
                readString(payload.generated_at),
            stale_after:
                readString(envelope.stale_after) ??
                readString(payload.stale_after),
            partial_data:
                readBoolean(envelope.partial_data) ??
                readBoolean(payload.partial_data) ??
                errors.length > 0,
            unavailable_dependencies: readStringArray(
                envelope.unavailable_dependencies ??
                    payload.unavailable_dependencies
            ),
        };
    };

export const fetchAdminUsers = async (
    options: { bypassCache?: boolean } = {}
): Promise<AdminUserRecord[]> => {
    const endpoint = options.bypassCache
        ? `${ADMIN_USERS_ENDPOINT}?_=${Date.now()}`
        : ADMIN_USERS_ENDPOINT;
    const response = await apiClient.get<unknown>(endpoint);

    return getUserCollection(response.data)
        .map((entry) => normalizeUser(entry))
        .filter((entry): entry is AdminUserRecord => entry !== null);
};

export const createAdminUser = async (
    payload: AdminUserCreatePayload
): Promise<AdminUserRecord> => {
    const response = await apiClient.post<unknown>(
        ADMIN_USERS_ENDPOINT,
        payload
    );
    return normalizeUserResponse(response.data);
};

export const updateAdminUser = async (
    userId: string,
    payload: AdminUserUpdatePayload
): Promise<Partial<AdminUserRecord>> => {
    const response = await apiClient.patch<unknown>(
        `${ADMIN_USERS_ENDPOINT}${userId}/`,
        payload
    );
    return normalizeUserUpdateResponse(response.data);
};

export const deleteAdminUser = async (userId: string): Promise<void> => {
    await apiClient.delete(`${ADMIN_USERS_ENDPOINT}${userId}/`);
};
