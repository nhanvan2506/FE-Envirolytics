import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import type { Dayjs } from 'dayjs';
import dayjs from 'dayjs';
import customParseFormat from 'dayjs/plugin/customParseFormat';
import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import CustomSelect from '../../../components/CustomSelect';
import DateTimeField from '../../../components/DateTimeField';
import apiClient from '../../../services/apiClient';
import { uploadAttachments } from '../../../services/attachmentService';
import styles from './ActivityCreate.module.css';

dayjs.extend(customParseFormat);

// Matches Activity.category choices on BE
type ActivityCategory =
    | 'community_support'
    | 'charity'
    | 'environment'
    | 'education'
    | 'healthcare';

interface ActivityFormData {
    name: string; // UI name -> maps to BE "title"
    description: string;
    category: ActivityCategory;
    startDate: Dayjs | null;
    endDate: Dayjs | null;
    maxParticipants: number;

    // Attachments - will be uploaded after activity creation
    files: File[];
}

interface CreateActivityResponse {
    id: string;
    title: string;
    description: string;
    campaign: string;
    max_participants: number;
    category: ActivityCategory;
    start_at: string;
    end_at: string;
}

interface CampaignDateRange {
    start_at: string;
    end_at: string;
}

interface ApiErrorData {
    detail?: string;
    message?: string;
    [key: string]: unknown;
}

interface FilePreview {
    file: File;
    preview: string; // image preview (data URL) if image
    size: string;
}

const formatApiErrorValue = (value: unknown): string => {
    if (Array.isArray(value)) return value.map(formatApiErrorValue).join(' ');
    if (typeof value === 'string') return value;
    if (value && typeof value === 'object')
        return formatApiErrorData(value as ApiErrorData);
    return String(value);
};

const formatApiErrorData = (data?: ApiErrorData): string => {
    if (!data) return 'Failed to create activity';

    if (data.detail) return data.detail;
    if (data.message) return data.message;

    const fieldLabels: Record<string, string> = {
        title: 'Activity name',
        description: 'Description',
        max_participants: 'Maximum participants',
        category: 'Category',
        start_at: 'Start date',
        end_at: 'End date',
        non_field_errors: 'Error',
    };

    const messages = Object.entries(data).map(([field, value]) => {
        const label = fieldLabels[field] || field;
        return `${label}: ${formatApiErrorValue(value)}`;
    });

    return messages.length > 0
        ? messages.join(' ')
        : 'Failed to create activity';
};

const mapApiFieldErrors = (data?: ApiErrorData): Record<string, string> => {
    if (!data) return {};

    const fieldMap: Record<string, string> = {
        title: 'name',
        description: 'description',
        max_participants: 'maxParticipants',
        category: 'category',
        start_at: 'startDate',
        end_at: 'endDate',
    };

    return Object.entries(fieldMap).reduce<Record<string, string>>(
        (acc, [apiField, formField]) => {
            if (data[apiField])
                acc[formField] = formatApiErrorValue(data[apiField]);
            return acc;
        },
        {}
    );
};

const ActivityCreate: React.FC = () => {
    const navigate = useNavigate();
    const { campaignId } = useParams<{ campaignId: string }>();

    const [formData, setFormData] = useState<ActivityFormData>({
        name: '',
        description: '',
        category: 'community_support',
        startDate: null,
        endDate: null,
        maxParticipants: 50,
        files: [],
    });

    const [errors, setErrors] = useState<Record<string, string>>({});
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [filePreviews, setFilePreviews] = useState<FilePreview[]>([]);
    const [campaignDateRange, setCampaignDateRange] =
        useState<CampaignDateRange | null>(null);

    useEffect(() => {
        if (!campaignId) return;

        let isMounted = true;

        apiClient
            .get<CampaignDateRange>(`/campaign/${campaignId}/`)
            .then((response) => {
                if (isMounted) setCampaignDateRange(response.data);
            })
            .catch((error: unknown) => {
                console.error('Failed to load campaign date range:', error);
            });

        return () => {
            isMounted = false;
        };
    }, [campaignId]);

    const handleInputChange = (
        field: keyof ActivityFormData,
        value: string | number | File[] | ActivityCategory
    ) => {
        setFormData((prev) => ({ ...prev, [field]: value }));

        if (errors[field]) {
            setErrors((prev) => ({ ...prev, [field]: '' }));
        }
    };

    const handleDateChange = (
        field: 'startDate' | 'endDate',
        date: Dayjs | null
    ) => {
        setFormData((prev) => ({ ...prev, [field]: date }));

        if (errors[field]) {
            setErrors((prev) => ({ ...prev, [field]: '' }));
        }
    };

    const formatFileSize = (bytes: number): string => {
        if (bytes === 0) return '0 Bytes';
        const k = 1024;
        const sizes = ['Bytes', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return (
            Math.round((bytes / Math.pow(k, i)) * 100) / 100 + ' ' + sizes[i]
        );
    };

    const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
        const selectedFiles = Array.from(e.target.files || []);
        const maxFileSize = 5 * 1024 * 1024; // 5MB

        const allowedTypes = [
            'image/jpeg',
            'image/png',
            'image/gif',
            'application/pdf',
            'application/msword',
            'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
            'application/vnd.ms-excel',
            'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        ];

        const newFiles: File[] = [];
        const newPreviews: FilePreview[] = [];

        selectedFiles.forEach((file) => {
            if (file.size > maxFileSize) {
                setErrors((prev) => ({
                    ...prev,
                    files: `File "${file.name}" is too large. Maximum size is 5MB.`,
                }));
                return;
            }

            if (!allowedTypes.includes(file.type)) {
                setErrors((prev) => ({
                    ...prev,
                    files: `File type "${file.type}" is not allowed. Please use images, PDF, or document files.`,
                }));
                return;
            }

            newFiles.push(file);

            if (file.type.startsWith('image/')) {
                const reader = new FileReader();
                reader.onload = (event) => {
                    setFilePreviews((prev) => [
                        ...prev,
                        {
                            file,
                            preview: (event.target?.result as string) || '',
                            size: formatFileSize(file.size),
                        },
                    ]);
                };
                reader.readAsDataURL(file);
            } else {
                newPreviews.push({
                    file,
                    preview: '',
                    size: formatFileSize(file.size),
                });
            }
        });

        if (newFiles.length > 0) {
            setFormData((prev) => ({
                ...prev,
                files: [...prev.files, ...newFiles],
            }));
            if (newPreviews.length > 0) {
                setFilePreviews((prev) => [...prev, ...newPreviews]);
            }

            if (errors.files) {
                setErrors((prev) => {
                    const next = { ...prev };
                    delete next.files;
                    return next;
                });
            }
        }

        e.target.value = '';
    };

    const handleRemoveFile = (index: number) => {
        setFormData((prev) => ({
            ...prev,
            files: prev.files.filter((_, i) => i !== index),
        }));
        setFilePreviews((prev) => prev.filter((_, i) => i !== index));
    };

    const validateForm = (): boolean => {
        const newErrors: Record<string, string> = {};

        if (!formData.name.trim()) newErrors.name = 'Activity name is required';
        if (!formData.description.trim())
            newErrors.description = 'Description is required';

        if (!formData.startDate) newErrors.startDate = 'Start date is required';
        if (!formData.endDate) newErrors.endDate = 'End date is required';

        if (
            formData.startDate &&
            formData.endDate &&
            !formData.endDate.isAfter(formData.startDate, 'day')
        ) {
            newErrors.endDate = 'End date must be after start date';
        }

        if (formData.startDate && campaignDateRange) {
            const campaignStart = dayjs(campaignDateRange.start_at);
            if (formData.startDate.isBefore(campaignStart, 'day')) {
                newErrors.startDate = `Start date must be on or after ${campaignStart.format('DD/MM/YYYY')}`;
            }
        }

        if (formData.endDate && campaignDateRange) {
            const campaignEnd = dayjs(campaignDateRange.end_at);
            if (formData.endDate.isAfter(campaignEnd, 'day')) {
                newErrors.endDate = `End date must be on or before ${campaignEnd.format('DD/MM/YYYY')}`;
            }
        }

        if (
            !Number.isFinite(formData.maxParticipants) ||
            formData.maxParticipants < 1
        ) {
            newErrors.maxParticipants = 'Max participants must be at least 1';
        }

        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        if (!campaignId) {
            setErrors((prev) => ({
                ...prev,
                submit: 'Missing campaignId in route.',
            }));
            return;
        }

        if (!validateForm()) return;

        setIsSubmitting(true);

        try {
            // BE expects: title, description, max_participants, category, start_at, end_at
            // campaign is set from URL context on BE (serializer context + create())
            const payload = {
                title: formData.name.trim(),
                description: formData.description.trim(),
                max_participants: Number(formData.maxParticipants),
                category: formData.category,
                start_at: formData.startDate!.format('YYYY-MM-DD'),
                end_at: formData.endDate!.format('YYYY-MM-DD'),
            };

            const response = await apiClient.post<CreateActivityResponse>(
                `/campaign/${campaignId}/activity/create/`,
                payload
            );

            const createdActivityId = response.data.id;

            // Upload attachments if any files were selected
            if (formData.files.length > 0 && createdActivityId) {
                const uploadResult = await uploadAttachments(
                    formData.files,
                    'activity',
                    createdActivityId
                );

                if (uploadResult.success.length > 0) {
                    console.log(
                        `${uploadResult.success.length} attachments uploaded successfully`
                    );
                }

                if (uploadResult.failed.length > 0) {
                    console.error(
                        `${uploadResult.failed.length} attachments failed to upload:`,
                        uploadResult.failed.map(
                            (f) => `${f.file.name}: ${f.error}`
                        )
                    );
                    // Activity created but some attachments failed - still navigate
                    // The user can upload failed attachments later from the activity detail page
                }
            }

            navigate(`/campaign/${campaignId}`);
        } catch (error: unknown) {
            const axiosError = error as {
                response?: { data?: ApiErrorData };
            };
            const responseData = axiosError?.response?.data;
            const msg = formatApiErrorData(responseData);
            setErrors((prev) => ({
                ...prev,
                ...mapApiFieldErrors(responseData),
                submit: msg,
            }));
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleCancel = () => navigate(`/campaign/${campaignId}`);
    const handleBack = () => navigate(`/campaign/${campaignId}`);

    return (
        <div className={styles['activityCreateContainer']}>
            <div className={styles['createMain']}>
                {/* Header */}
                <div className={styles['createHeader']}>
                    <button
                        className={styles['backBtn']}
                        onClick={handleBack}
                        type="button"
                    >
                        <ArrowBackIcon sx={{ fontSize: 20 }} />
                        <span>Back</span>
                    </button>
                    <h1 className={styles['headerTitle']}>
                        Create New Activity
                    </h1>
                </div>

                {/* Form Card */}
                <div className={styles['formCard']}>
                    <form onSubmit={handleSubmit}>
                        {/* Form Section */}
                        <div className={styles['formSection']}>
                            <h2 className={styles['sectionTitle']}>
                                Activity Information
                            </h2>

                            {/* Activity Name */}
                            <div className={styles['formGroup']}>
                                <label
                                    htmlFor="name"
                                    className={styles['formLabel']}
                                >
                                    Activity Name *
                                </label>
                                <input
                                    type="text"
                                    id="name"
                                    className={`${styles['formInput']} ${errors.name ? styles['inputError'] : ''}`}
                                    placeholder="Enter activity name"
                                    value={formData.name}
                                    onChange={(e) =>
                                        handleInputChange(
                                            'name',
                                            e.target.value
                                        )
                                    }
                                />
                                {errors.name && (
                                    <span className={styles['errorMessage']}>
                                        {errors.name}
                                    </span>
                                )}
                            </div>

                            {/* Description */}
                            <div className={styles['formGroup']}>
                                <label
                                    htmlFor="description"
                                    className={styles['formLabel']}
                                >
                                    Description *
                                </label>
                                <textarea
                                    id="description"
                                    className={`${styles['formTextarea']} ${
                                        errors.description
                                            ? styles['inputError']
                                            : ''
                                    }`}
                                    placeholder="Enter activity description"
                                    rows={5}
                                    value={formData.description}
                                    onChange={(e) =>
                                        handleInputChange(
                                            'description',
                                            e.target.value
                                        )
                                    }
                                />
                                {errors.description && (
                                    <span className={styles['errorMessage']}>
                                        {errors.description}
                                    </span>
                                )}
                            </div>

                            {/* Category */}
                            <div className={styles['formGroup']}>
                                <label
                                    htmlFor="category"
                                    className={styles['formLabel']}
                                >
                                    Category
                                </label>
                                <CustomSelect
                                    value={formData.category}
                                    onChange={(value) =>
                                        handleInputChange(
                                            'category',
                                            value as ActivityCategory
                                        )
                                    }
                                    options={[
                                        {
                                            value: 'community_support',
                                            label: 'Community Support',
                                        },
                                        { value: 'charity', label: 'Charity' },
                                        {
                                            value: 'environment',
                                            label: 'Environment',
                                        },
                                        {
                                            value: 'education',
                                            label: 'Education',
                                        },
                                        {
                                            value: 'healthcare',
                                            label: 'Healthcare',
                                        },
                                    ]}
                                    ariaLabel="Activity category"
                                />
                            </div>

                            {/* Start and End Dates */}
                            <div className={styles['formRow']}>
                                <div className={styles['formGroup']}>
                                    <label
                                        htmlFor="startDate"
                                        className={styles['formLabel']}
                                    >
                                        Start Date *
                                    </label>
                                    <DateTimeField
                                        type="date"
                                        value={
                                            formData.startDate
                                                ? formData.startDate.format(
                                                      'YYYY-MM-DD'
                                                  )
                                                : ''
                                        }
                                        onChange={(event) =>
                                            handleDateChange(
                                                'startDate',
                                                event.target.value
                                                    ? dayjs(event.target.value)
                                                    : null
                                            )
                                        }
                                        placeholder="DD/MM/YYYY"
                                        className={`${styles['formDateInput']} ${
                                            errors.startDate
                                                ? styles['inputError']
                                                : ''
                                        }`}
                                        invalid={Boolean(errors.startDate)}
                                    />
                                    {errors.startDate && (
                                        <span
                                            className={styles['errorMessage']}
                                        >
                                            {errors.startDate}
                                        </span>
                                    )}
                                </div>

                                <div className={styles['formGroup']}>
                                    <label
                                        htmlFor="endDate"
                                        className={styles['formLabel']}
                                    >
                                        End Date *
                                    </label>
                                    <DateTimeField
                                        type="date"
                                        value={
                                            formData.endDate
                                                ? formData.endDate.format(
                                                      'YYYY-MM-DD'
                                                  )
                                                : ''
                                        }
                                        onChange={(event) =>
                                            handleDateChange(
                                                'endDate',
                                                event.target.value
                                                    ? dayjs(event.target.value)
                                                    : null
                                            )
                                        }
                                        placeholder="DD/MM/YYYY"
                                        className={`${styles['formDateInput']} ${
                                            errors.endDate
                                                ? styles['inputError']
                                                : ''
                                        }`}
                                        invalid={Boolean(errors.endDate)}
                                    />
                                    {errors.endDate && (
                                        <span
                                            className={styles['errorMessage']}
                                        >
                                            {errors.endDate}
                                        </span>
                                    )}
                                </div>
                            </div>

                            {/* Max Participants */}
                            <div className={styles['formGroup']}>
                                <label
                                    htmlFor="maxParticipants"
                                    className={styles['formLabel']}
                                >
                                    Maximum Participants
                                </label>
                                <input
                                    type="number"
                                    id="maxParticipants"
                                    className={`${styles['formInput']} ${
                                        errors.maxParticipants
                                            ? styles['inputError']
                                            : ''
                                    }`}
                                    placeholder="Enter maximum participants"
                                    min={1}
                                    value={formData.maxParticipants}
                                    onChange={(e) =>
                                        handleInputChange(
                                            'maxParticipants',
                                            Number(e.target.value)
                                        )
                                    }
                                />
                                {errors.maxParticipants && (
                                    <span className={styles['errorMessage']}>
                                        {errors.maxParticipants}
                                    </span>
                                )}
                            </div>
                        </div>

                        {/* Attachments Section */}
                        <div className={styles['formSection']}>
                            <h2 className={styles['sectionTitle']}>
                                Attachments
                            </h2>

                            <div className={styles['formGroup']}>
                                <label
                                    htmlFor="fileInput"
                                    className={styles['formLabel']}
                                >
                                    Upload Files
                                </label>
                                <div className={styles['fileUploadWrapper']}>
                                    <input
                                        type="file"
                                        id="fileInput"
                                        multiple
                                        className={styles['fileInput']}
                                        onChange={handleFileSelect}
                                        accept=".jpg,.jpeg,.png,.gif,.pdf,.doc,.docx,.xls,.xlsx"
                                    />
                                    <label
                                        htmlFor="fileInput"
                                        className={styles['fileUploadLabel']}
                                    >
                                        <span className={styles['uploadIcon']}>
                                            📎
                                        </span>
                                        <span className={styles['uploadText']}>
                                            Click to select files or drag and
                                            drop
                                        </span>
                                        <span className={styles['uploadHint']}>
                                            Supported: JPG, PNG, GIF, PDF, DOC,
                                            XLS (max 5MB each)
                                        </span>
                                    </label>
                                </div>

                                {errors.files && (
                                    <span className={styles['errorMessage']}>
                                        {errors.files}
                                    </span>
                                )}
                            </div>

                            {filePreviews.length > 0 && (
                                <div
                                    className={styles['filePreviewsContainer']}
                                >
                                    <h3 className={styles['previewTitle']}>
                                        Files ({filePreviews.length})
                                    </h3>
                                    <div className={styles['filePreviewsGrid']}>
                                        {filePreviews.map((fp, index) => (
                                            <div
                                                key={index}
                                                className={
                                                    styles['filePreviewItem']
                                                }
                                            >
                                                {fp.preview ? (
                                                    <img
                                                        src={fp.preview}
                                                        alt={fp.file.name}
                                                        className={
                                                            styles[
                                                                'filePreviewImage'
                                                            ]
                                                        }
                                                    />
                                                ) : (
                                                    <div
                                                        className={
                                                            styles[
                                                                'filePreviewPlaceholder'
                                                            ]
                                                        }
                                                    >
                                                        <span
                                                            className={
                                                                styles[
                                                                    'fileIcon'
                                                                ]
                                                            }
                                                        >
                                                            📄
                                                        </span>
                                                    </div>
                                                )}

                                                <div
                                                    className={
                                                        styles[
                                                            'filePreviewInfo'
                                                        ]
                                                    }
                                                >
                                                    <p
                                                        className={
                                                            styles['fileName']
                                                        }
                                                    >
                                                        {fp.file.name}
                                                    </p>
                                                    <p
                                                        className={
                                                            styles['fileSize']
                                                        }
                                                    >
                                                        {fp.size}
                                                    </p>
                                                </div>

                                                <button
                                                    type="button"
                                                    className={
                                                        styles['removeFileBtn']
                                                    }
                                                    onClick={() =>
                                                        handleRemoveFile(index)
                                                    }
                                                    title="Remove file"
                                                >
                                                    ✕
                                                </button>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* Actions */}
                        <div className={styles['formActions']}>
                            <button
                                type="button"
                                className={styles['cancelBtn']}
                                onClick={handleCancel}
                            >
                                Cancel
                            </button>
                            <button
                                type="submit"
                                className={styles['submitBtn']}
                                disabled={isSubmitting}
                            >
                                {isSubmitting
                                    ? 'Creating...'
                                    : 'Create Activity'}
                            </button>
                        </div>

                        {errors.submit && (
                            <div className={styles['submitError']}>
                                <span>{errors.submit}</span>
                            </div>
                        )}
                    </form>
                </div>
            </div>
        </div>
    );
};

export default ActivityCreate;
