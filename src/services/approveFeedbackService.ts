import apiClient from './apiClient';

const FEEDBACK_MODERATION_ENDPOINT = '/feedback/moderation/';

export type FeedbackModerationStatus =
    | 'pending'
    | 'approved'
    | 'rejected'
    | 'canceled'
    | 'hidden';

export type FeedbackSubjectType = 'hazard' | 'system' | 'forecast';

export type FeedbackAuthorRole = 'civilian' | 'local_government' | 'admin';

export interface FeedbackAttachmentRecord {
    id: string;
    file_name: string;
    file_url: string | null;
    file: string | null;
    file_size: number | null;
    mime_type: string | null;
    created_at: string | null;
    updated_at: string | null;
}

export interface FeedbackCommentRecord {
    id: string;
    author_id: string;
    text: string;
    created_at: string | null;
    updated_at: string | null;
}

export interface FeedbackModerationRecord {
    id: string;
    author_id: string;
    author_role: FeedbackAuthorRole | string;
    subject_type: FeedbackSubjectType | string;
    campaign_id: string | null;
    location_code: number | null;
    text: string;
    status: FeedbackModerationStatus | string;
    moderation_reason: string | null;
    moderation_by: string | null;
    is_deleted: boolean;
    deleted_at: string | null;
    deleted_by_id: string | null;
    created_at: string | null;
    updated_at: string | null;
    moderated_at: string | null;
    attachments: FeedbackAttachmentRecord[];
    comments: FeedbackCommentRecord[];
    likes_count: number;
    comments_count: number;
    is_liked_by_user: boolean;
}

export interface ModerateFeedbackPayload {
    status: Extract<
        FeedbackModerationStatus,
        'approved' | 'rejected' | 'hidden'
    >;
    moderation_reason?: string;
}

export interface SoftDeleteFeedbackPayload {
    deletion_reason?: string;
}

interface FeedbackModerationListResponse {
    count: number;
    next: string | null;
    previous: string | null;
    results: FeedbackModerationRecord[];
}

const isRecord = (value: unknown): value is Record<string, unknown> => {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
};

const readString = (value: unknown): string | null => {
    return typeof value === 'string' && value.trim().length > 0 ? value : null;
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

const normalizeAttachment = (
    value: unknown
): FeedbackAttachmentRecord | null => {
    if (!isRecord(value)) {
        return null;
    }

    const id = readString(value.id);
    const fileName = readString(value.file_name);

    if (!id || !fileName) {
        return null;
    }

    return {
        id,
        file_name: fileName,
        file_url: readString(value.file_url),
        file: readString(value.file),
        file_size: readNumber(value.file_size),
        mime_type: readString(value.mime_type),
        created_at: readString(value.created_at),
        updated_at: readString(value.updated_at),
    };
};

const normalizeComment = (value: unknown): FeedbackCommentRecord | null => {
    if (!isRecord(value)) {
        return null;
    }

    const id = readString(value.id);
    const authorId = readString(value.author_id);
    const text = readString(value.text) ?? '';

    if (!id || !authorId) {
        return null;
    }

    return {
        id,
        author_id: authorId,
        text,
        created_at: readString(value.created_at),
        updated_at: readString(value.updated_at),
    };
};

const normalizeFeedbackModerationRecord = (
    value: unknown
): FeedbackModerationRecord | null => {
    if (!isRecord(value)) {
        return null;
    }

    const id = readString(value.id);
    const authorId = readString(value.author_id);
    const text = readString(value.text) ?? '';

    if (!id || !authorId) {
        return null;
    }

    const attachments = Array.isArray(value.attachments)
        ? value.attachments
              .map((attachment) => normalizeAttachment(attachment))
              .filter(
                  (attachment): attachment is FeedbackAttachmentRecord =>
                      attachment !== null
              )
        : [];

    const comments = Array.isArray(value.comments)
        ? value.comments
              .map((comment) => normalizeComment(comment))
              .filter(
                  (comment): comment is FeedbackCommentRecord =>
                      comment !== null
              )
        : [];

    return {
        id,
        author_id: authorId,
        author_role: readString(value.author_role) ?? 'civilian',
        subject_type: readString(value.subject_type) ?? 'system',
        campaign_id: readString(value.campaign_id),
        location_code: readNumber(value.location_code),
        text,
        status: readString(value.status) ?? 'pending',
        moderation_reason: readString(value.moderation_reason),
        moderation_by: readString(value.moderation_by),
        is_deleted: value.is_deleted === true,
        deleted_at: readString(value.deleted_at),
        deleted_by_id: readString(value.deleted_by_id),
        created_at: readString(value.created_at),
        updated_at: readString(value.updated_at),
        moderated_at: readString(value.moderated_at),
        attachments,
        comments,
        likes_count: readNumber(value.likes_count) ?? 0,
        comments_count: readNumber(value.comments_count) ?? comments.length,
        is_liked_by_user: value.is_liked_by_user === true,
    };
};

const normalizeFeedbackModerationListResponse = (
    value: unknown
): FeedbackModerationListResponse => {
    if (Array.isArray(value)) {
        return {
            count: value.length,
            next: null,
            previous: null,
            results: value
                .map((item) => normalizeFeedbackModerationRecord(item))
                .filter(
                    (item): item is FeedbackModerationRecord => item !== null
                ),
        };
    }

    if (!isRecord(value)) {
        return {
            count: 0,
            next: null,
            previous: null,
            results: [],
        };
    }

    const rawResults = Array.isArray(value.results) ? value.results : [];

    return {
        count: readNumber(value.count) ?? rawResults.length,
        next: readString(value.next),
        previous: readString(value.previous),
        results: rawResults
            .map((item) => normalizeFeedbackModerationRecord(item))
            .filter((item): item is FeedbackModerationRecord => item !== null),
    };
};

export const fetchPendingModerationFeedbackCount =
    async (): Promise<number> => {
        const response = await apiClient.get<unknown>(
            FEEDBACK_MODERATION_ENDPOINT,
            {
                params: {
                    status: 'pending',
                    is_deleted: 'false',
                    page_size: '1',
                },
            }
        );
        const page = normalizeFeedbackModerationListResponse(response.data);

        return page.count;
    };

export const listModerationFeedbacks = async (): Promise<
    FeedbackModerationRecord[]
> => {
    const aggregatedResults: FeedbackModerationRecord[] = [];
    let nextUrl: string | null = FEEDBACK_MODERATION_ENDPOINT;

    while (nextUrl) {
        const response = await apiClient.get<unknown>(nextUrl);
        const page = normalizeFeedbackModerationListResponse(response.data);
        aggregatedResults.push(...page.results);
        nextUrl = page.next;
    }

    return aggregatedResults;
};

export const getModerationFeedbackDetail = async (
    feedbackId: string
): Promise<FeedbackModerationRecord> => {
    const response = await apiClient.get<unknown>(`/feedback/${feedbackId}/`);
    const feedback = normalizeFeedbackModerationRecord(response.data);

    if (!feedback) {
        throw new Error('Feedback detail response is invalid.');
    }

    return feedback;
};

export const moderateFeedback = async (
    feedbackId: string,
    payload: ModerateFeedbackPayload
): Promise<FeedbackModerationRecord> => {
    const requestBody: Record<string, string> = {
        status: payload.status,
    };

    if (
        payload.moderation_reason &&
        payload.moderation_reason.trim().length > 0
    ) {
        requestBody.moderation_reason = payload.moderation_reason.trim();
    }

    await apiClient.patch<unknown>(
        `/feedback/moderation/${feedbackId}/`,
        requestBody
    );

    return getModerationFeedbackDetail(feedbackId);
};

export const softDeleteFeedback = async (
    feedbackId: string,
    payload: SoftDeleteFeedbackPayload = {}
): Promise<FeedbackModerationRecord> => {
    const requestBody: Record<string, string> = {};

    if (payload.deletion_reason && payload.deletion_reason.trim().length > 0) {
        requestBody.deletion_reason = payload.deletion_reason.trim();
    }

    const response = await apiClient.post<unknown>(
        `/feedback/moderation/${feedbackId}/soft-delete/`,
        requestBody
    );
    const feedback = normalizeFeedbackModerationRecord(response.data);

    if (!feedback) {
        throw new Error('Soft-delete feedback response is invalid.');
    }

    return feedback;
};

export default {
    fetchPendingModerationFeedbackCount,
    listModerationFeedbacks,
    getModerationFeedbackDetail,
    moderateFeedback,
    softDeleteFeedback,
};
