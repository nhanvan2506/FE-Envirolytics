import axios from 'axios';
import apiClient from './apiClient';

// =====================
// Types
// =====================
// 1. Mở rộng loại owner: Thêm "feedback"
export type AttachmentOwnerType = 'campaign' | 'activity' | 'feedback';

export interface Attachment {
    id: string;
    file: string; // URL to the file
    file_name: string;
    file_size: number;
    file_type?: string;
    mime_type?: string;
    content_type?: string;
    owner_type: AttachmentOwnerType;
    owner_id: string;
    uploaded_by: string;
    uploaded_by_name?: string;
    created_at: string;
    updated_at: string;
}

export const getAttachmentFileType = (attachment: Attachment): string => {
    return (
        attachment.file_type ||
        attachment.mime_type ||
        attachment.content_type ||
        ''
    );
};

export interface AttachmentListResponse {
    count: number;
    next: string | null;
    previous: string | null;
    results: Attachment[];
}

export interface UploadAttachmentParams {
    file: File;
    owner_type: AttachmentOwnerType;
    owner_id: string;
}

// =====================
// API URL Routing Helper
// =====================
/**
 * Helper: Xác định endpoint upload chính xác dựa vào owner_type
 */
const getUploadEndpoint = (
    ownerType: AttachmentOwnerType,
    ownerId: string
): string => {
    switch (ownerType) {
        case 'campaign':
        case 'activity':
            // Campaign và Activity dùng chung endpoint này theo thiết kế ban đầu
            return '/campaign/attachments/upload/';
        case 'feedback':
            // Endpoint riêng của Feedback
            return `/feedback/${ownerId}/attachments/`;
        default:
            // Fallback
            return '/campaign/attachments/upload/';
    }
};

// =====================
// Attachment Service
// =====================

const nonRetriableUploadStatuses = new Set([400, 401, 403, 413, 429]);

export const CAMPAIGN_ATTACHMENT_MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024;
export const CAMPAIGN_ATTACHMENT_ALLOWED_EXTENSIONS = [
    '.jpg',
    '.jpeg',
    '.png',
    '.webp',
    '.pdf',
    '.txt',
    '.csv',
] as const;
export const CAMPAIGN_ATTACHMENT_ACCEPT =
    CAMPAIGN_ATTACHMENT_ALLOWED_EXTENSIONS.join(',');
export const CAMPAIGN_ATTACHMENT_ALLOWED_TYPES_LABEL =
    'JPG, JPEG, PNG, WEBP, PDF, TXT, or CSV';

const shouldRetryMultipartFallback = (error: unknown): boolean => {
    if (!axios.isAxiosError(error)) return true;
    const status = error.response?.status;
    return !status || !nonRetriableUploadStatuses.has(status);
};

type ApiErrorDetail =
    | string
    | string[]
    | Record<string, unknown>
    | null
    | undefined;

const stringifyApiErrorDetail = (value: ApiErrorDetail): string => {
    if (!value) return '';
    if (typeof value === 'string') return value;
    if (Array.isArray(value)) {
        return value.map((item) => stringifyApiErrorDetail(item)).join(' ');
    }
    return Object.entries(value)
        .map(([field, detail]) => {
            const message = stringifyApiErrorDetail(detail as ApiErrorDetail);
            return message ? `${field}: ${message}` : '';
        })
        .filter(Boolean)
        .join(' ');
};

export const getUploadErrorMessage = (
    error: unknown,
    fallback = 'Upload failed'
): string => {
    if (axios.isAxiosError(error)) {
        const message = stringifyApiErrorDetail(
            error.response?.data as ApiErrorDetail
        );
        if (message) return message;
    }

    if (error instanceof Error && !axios.isAxiosError(error)) {
        return error.message;
    }

    return fallback;
};

export const validateCampaignAttachmentFile = (file: File): string | null => {
    if (file.size > CAMPAIGN_ATTACHMENT_MAX_FILE_SIZE_BYTES) {
        return `File "${file.name}" is too large. Maximum size is 5MB.`;
    }

    const extension = file.name.includes('.')
        ? `.${file.name.split('.').pop()?.toLowerCase()}`
        : '';

    if (
        !CAMPAIGN_ATTACHMENT_ALLOWED_EXTENSIONS.includes(
            extension as (typeof CAMPAIGN_ATTACHMENT_ALLOWED_EXTENSIONS)[number]
        )
    ) {
        return `File "${file.name}" type is not allowed. Allowed file types: ${CAMPAIGN_ATTACHMENT_ALLOWED_TYPES_LABEL}.`;
    }

    return null;
};

/**
 * Upload a new attachment (Universal)
 */
export const uploadAttachment = async (
    params: UploadAttachmentParams
): Promise<Attachment> => {
    const formData = new FormData();
    formData.append('file', params.file);
    formData.append('owner_type', params.owner_type);
    formData.append('owner_id', params.owner_id);

    // Gọi Helper để lấy đúng URL
    const endpoint = getUploadEndpoint(params.owner_type, params.owner_id);

    try {
        // Dùng transformRequest để đảm bảo FormData được gửi đúng cách với boundary chuẩn
        const response = await apiClient.post<Attachment>(endpoint, formData, {
            transformRequest: [
                (data, headers) => {
                    // Xoá Content-Type ép cứng (như application/json)
                    delete headers['Content-Type'];
                    delete headers['content-type'];
                    return data;
                },
            ],
        });

        return response.data;
    } catch (error) {
        if (!shouldRetryMultipartFallback(error)) {
            return Promise.reject(error);
        }

        // Retry only for transport or multipart header compatibility errors.
        console.warn(
            'Upload without Content-Type failed, trying fallback...',
            error
        );
        const fallbackResponse = await apiClient.post<Attachment>(
            endpoint,
            formData,
            {
                headers: {
                    'Content-Type': 'multipart/form-data',
                },
            }
        );
        return fallbackResponse.data;
    }
};

export interface UploadResult {
    success: Attachment[];
    failed: { file: File; error: string }[];
}

/**
 * Upload multiple attachments
 * Continues uploading even if individual files fail
 */
export const uploadAttachments = async (
    files: File[],
    owner_type: AttachmentOwnerType,
    owner_id: string
): Promise<UploadResult> => {
    const results: UploadResult = {
        success: [],
        failed: [],
    };

    for (const file of files) {
        try {
            const attachment = await uploadAttachment({
                file,
                owner_type,
                owner_id,
            });
            results.success.push(attachment);
        } catch (error: unknown) {
            const errorMessage = getUploadErrorMessage(error);
            results.failed.push({ file, error: errorMessage });
            console.error(`Failed to upload ${file.name}:`, errorMessage);
        }
    }

    return results;
};

/**
 * List attachments by query params
 */
export const listAttachments = async (
    owner_type: AttachmentOwnerType,
    owner_id: string
): Promise<Attachment[]> => {
    // Rẽ nhánh URL cho list
    let url = `/campaign/attachments/`;
    if (owner_type === 'feedback') {
        url = `/feedback/${owner_id}/attachments/`; // Giả định API GET của feedback
    }

    const response = await apiClient.get<AttachmentListResponse | Attachment[]>(
        url,
        {
            params: { owner_type, owner_id },
        }
    );

    if (Array.isArray(response.data)) {
        return response.data;
    }
    return response.data.results;
};

/**
 * Get a single attachment by ID
 */
export const getAttachment = async (
    attachmentId: string,
    owner_type: AttachmentOwnerType = 'campaign' // Thêm tham số mặc định để rẽ nhánh
): Promise<Attachment> => {
    let url = `/campaign/attachments/${attachmentId}/`;
    if (owner_type === 'feedback') {
        url = `/feedback/attachments/${attachmentId}/`;
    }

    const response = await apiClient.get<Attachment>(url);
    return response.data;
};

/**
 * Soft-delete an attachment
 */
export const deleteAttachment = async (
    attachmentId: string,
    owner_type: AttachmentOwnerType = 'campaign'
): Promise<void> => {
    // Feedback API xài DELETE method, Campaign xài PATCH method (dựa theo API doc cũ)
    if (owner_type === 'feedback') {
        await apiClient.delete(`/feedback/attachments/${attachmentId}/`);
    } else {
        await apiClient.patch(`/campaign/attachments/${attachmentId}/delete/`);
    }
};

/**
 * Format file size for display
 */
export const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + ' ' + sizes[i];
};

/**
 * Get file extension from filename
 */
export const getFileExtension = (filename: string): string => {
    const parts = filename.split('.');
    return parts.length > 1 ? parts.pop()?.toUpperCase() || '' : '';
};

/**
 * Check if file type is an image
 */
export const isImageFile = (fileType: string | undefined | null): boolean => {
    if (!fileType) return false;
    return fileType.startsWith('image/');
};

/**
 * Get icon type based on file type/extension
 */
export const getFileIconType = (
    fileType: string | undefined | null
): 'image' | 'pdf' | 'doc' | 'excel' | 'file' => {
    if (!fileType) return 'file';
    if (fileType.startsWith('image/')) return 'image';
    if (fileType === 'application/pdf') return 'pdf';
    if (
        fileType === 'application/msword' ||
        fileType ===
            'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    ) {
        return 'doc';
    }
    if (
        fileType === 'application/vnd.ms-excel' ||
        fileType ===
            'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    ) {
        return 'excel';
    }
    return 'file';
};

// Giữ nguyên các hàm đặc thù của Campaign
export const listCampaignAttachments = async (
    campaignId: string
): Promise<Attachment[]> => {
    const response = await apiClient.get<AttachmentListResponse | Attachment[]>(
        `/campaign/${campaignId}/attachments/`
    );
    return Array.isArray(response.data) ? response.data : response.data.results;
};

export const listActivityAttachments = async (
    campaignId: string,
    activityId: string
): Promise<Attachment[]> => {
    const response = await apiClient.get<AttachmentListResponse | Attachment[]>(
        `/campaign/${campaignId}/activity/${activityId}/attachments/`
    );
    return Array.isArray(response.data) ? response.data : response.data.results;
};

export default {
    uploadAttachment,
    uploadAttachments,
    listAttachments,
    listCampaignAttachments,
    listActivityAttachments,
    getAttachment,
    deleteAttachment,
    formatFileSize,
    getFileExtension,
    isImageFile,
    getFileIconType,
};
