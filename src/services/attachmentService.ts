import apiClient from "./apiClient";

// =====================
// Types
// =====================
export type AttachmentOwnerType = "campaign" | "activity";

export interface Attachment {
  id: string;
  file: string; // URL to the file
  file_name: string;
  file_size: number;
  file_type?: string; // MIME type (may be optional depending on backend)
  mime_type?: string; // Alternative field name for MIME type
  content_type?: string; // Another alternative field name
  owner_type: AttachmentOwnerType;
  owner_id: string;
  uploaded_by: string;
  uploaded_by_name?: string;
  created_at: string;
  updated_at: string;
}

/**
 * Get the file type from an attachment, checking multiple possible field names
 */
export const getAttachmentFileType = (attachment: Attachment): string => {
  return (
    attachment.file_type ||
    attachment.mime_type ||
    attachment.content_type ||
    ""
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
// Attachment Service
// =====================

/**
 * Upload a new attachment
 * POST /api/campaign/attachments/upload/
 */
export const uploadAttachment = async (
  params: UploadAttachmentParams,
): Promise<Attachment> => {
  const formData = new FormData();
  formData.append("file", params.file);
  formData.append("owner_type", params.owner_type);
  formData.append("owner_id", params.owner_id);

  const response = await apiClient.post<Attachment>(
    "/campaign/attachments/upload/",
    formData,
    {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    },
  );

  return response.data;
};

export interface UploadResult {
  success: Attachment[];
  failed: { file: File; error: string }[];
}

/**
 * Upload multiple attachments
 * Continues uploading even if individual files fail
 * Returns both successful uploads and failed uploads with errors
 */
export const uploadAttachments = async (
  files: File[],
  owner_type: AttachmentOwnerType,
  owner_id: string,
): Promise<UploadResult> => {
  const results: UploadResult = {
    success: [],
    failed: [],
  };

  for (const file of files) {
    try {
      const attachment = await uploadAttachment({ file, owner_type, owner_id });
      results.success.push(attachment);
    } catch (error: unknown) {
      const axiosError = error as {
        response?: { data?: { detail?: string; message?: string } };
      };
      const errorMessage =
        axiosError?.response?.data?.detail ||
        axiosError?.response?.data?.message ||
        "Upload failed";
      results.failed.push({ file, error: errorMessage });
      console.error(`Failed to upload ${file.name}:`, errorMessage);
    }
  }

  return results;
};

/**
 * List attachments by query params
 * GET /api/campaign/attachments/?owner_type=campaign&owner_id=<uuid>
 */
export const listAttachments = async (
  owner_type: AttachmentOwnerType,
  owner_id: string,
): Promise<Attachment[]> => {
  const response = await apiClient.get<AttachmentListResponse | Attachment[]>(
    `/campaign/attachments/`,
    {
      params: {
        owner_type,
        owner_id,
      },
    },
  );

  // Handle both paginated and non-paginated responses
  if (Array.isArray(response.data)) {
    return response.data;
  }

  return response.data.results;
};

/**
 * List attachments for a campaign (nested URL)
 * GET /api/campaign/<uuid>/attachments/
 */
export const listCampaignAttachments = async (
  campaignId: string,
): Promise<Attachment[]> => {
  const response = await apiClient.get<AttachmentListResponse | Attachment[]>(
    `/campaign/${campaignId}/attachments/`,
  );

  if (Array.isArray(response.data)) {
    return response.data;
  }

  return response.data.results;
};

/**
 * List attachments for an activity (nested URL)
 * GET /api/campaign/<uuid>/activity/<uuid>/attachments/
 */
export const listActivityAttachments = async (
  campaignId: string,
  activityId: string,
): Promise<Attachment[]> => {
  const response = await apiClient.get<AttachmentListResponse | Attachment[]>(
    `/campaign/${campaignId}/activity/${activityId}/attachments/`,
  );

  if (Array.isArray(response.data)) {
    return response.data;
  }

  return response.data.results;
};

/**
 * Get a single attachment by ID
 * GET /api/campaign/attachments/<uuid>/
 */
export const getAttachment = async (
  attachmentId: string,
): Promise<Attachment> => {
  const response = await apiClient.get<Attachment>(
    `/campaign/attachments/${attachmentId}/`,
  );

  return response.data;
};

/**
 * Soft-delete an attachment
 * PATCH /api/campaign/attachments/<uuid>/delete/
 */
export const deleteAttachment = async (attachmentId: string): Promise<void> => {
  await apiClient.patch(`/campaign/attachments/${attachmentId}/delete/`);
};

/**
 * Format file size for display
 */
export const formatFileSize = (bytes: number): string => {
  if (bytes === 0) return "0 Bytes";
  const k = 1024;
  const sizes = ["Bytes", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + " " + sizes[i];
};

/**
 * Get file extension from filename
 */
export const getFileExtension = (filename: string): string => {
  const parts = filename.split(".");
  return parts.length > 1 ? parts.pop()?.toUpperCase() || "" : "";
};

/**
 * Check if file type is an image
 */
export const isImageFile = (fileType: string | undefined | null): boolean => {
  if (!fileType) return false;
  return fileType.startsWith("image/");
};

/**
 * Get icon type based on file type/extension
 */
export const getFileIconType = (
  fileType: string | undefined | null,
): "image" | "pdf" | "doc" | "excel" | "file" => {
  if (!fileType) return "file";
  if (fileType.startsWith("image/")) return "image";
  if (fileType === "application/pdf") return "pdf";
  if (
    fileType === "application/msword" ||
    fileType ===
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
  ) {
    return "doc";
  }
  if (
    fileType === "application/vnd.ms-excel" ||
    fileType ===
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
  ) {
    return "excel";
  }
  return "file";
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
