/**
 * FUTURE IMPROVEMENTS:
 * =====================
 * 1. STATUS FIELD: Currently defaulting to 'draft'
 *    - Add UI option to set status (draft, published, etc.) if needed
 *    - For now, all new campaigns are created as drafts
 *
 * 2. FILE UPLOADS: Currently accepting file uploads but not processing them
 *    - Need to implement file upload to backend
 *    - Handle multiple file types and validation
 *    - Show upload progress
 */

import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import type { Dayjs } from 'dayjs';
import dayjs from 'dayjs';
import customParseFormat from 'dayjs/plugin/customParseFormat';
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { VIETNAM_PROVINCES } from '../../../config/vietnam-province';
import {
    CAMPAIGN_ATTACHMENT_ACCEPT,
    CAMPAIGN_ATTACHMENT_ALLOWED_TYPES_LABEL,
    uploadAttachments,
    validateCampaignAttachmentFile,
} from '../../../services/attachmentService';
import { createCampaign } from '../../../services/campaignService';
import styles from './CampaignCreate.module.css';

dayjs.extend(customParseFormat);

interface CampaignFormData {
    title: string;
    description: string;
    region_id: string;
    categories: string;
    start_at: Dayjs | null;
    end_at: Dayjs | null;
}

interface FilePreview {
    file: File;
    preview: string;
    size: string;
}

const CampaignCreate: React.FC = () => {
    const navigate = useNavigate();

    const [formData, setFormData] = useState<CampaignFormData>({
        title: '',
        description: '',
        region_id: '',
        categories: '',
        start_at: null,
        end_at: null,
    });

    const [attachments, setAttachments] = useState<FilePreview[]>([]);
    const [errors, setErrors] = useState<Record<string, string>>({});
    const [isSubmitting, setIsSubmitting] = useState(false);
    const handleInputChange = (
        field: keyof CampaignFormData,
        value: string | number
    ) => {
        setFormData((prev) => ({
            ...prev,
            [field]: value,
        }));
        // Clear error for this field when user starts typing
        if (errors[field]) {
            setErrors((prev) => ({
                ...prev,
                [field]: '',
            }));
        }
    };

    const handleDateChange = (
        field: 'start_at' | 'end_at',
        date: Dayjs | null
    ) => {
        setFormData((prev) => ({
            ...prev,
            [field]: date,
        }));
        if (errors[field]) {
            setErrors((prev) => ({
                ...prev,
                [field]: '',
            }));
        }
    };

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const files = e.target.files;
        if (!files) return;

        const newFiles: FilePreview[] = [];
        const fileErrors: string[] = [];
        for (let i = 0; i < files.length; i++) {
            const file = files[i];
            const validationError = validateCampaignAttachmentFile(file);

            if (validationError) {
                fileErrors.push(validationError);
                continue;
            }

            const size = (file.size / (1024 * 1024)).toFixed(2); // Convert to MB

            newFiles.push({
                file,
                preview: file.name,
                size: `${size} MB`,
            });
        }

        if (newFiles.length > 0) {
            setAttachments((prev) => [...prev, ...newFiles]);
        }

        setErrors((prev) => {
            const next = { ...prev };
            if (fileErrors.length > 0) {
                next.files = fileErrors.join(' ');
            } else {
                delete next.files;
            }
            return next;
        });

        e.target.value = '';
    };

    const removeAttachment = (index: number) => {
        setAttachments((prev) => prev.filter((_, i) => i !== index));
    };

    const validateForm = (): boolean => {
        const newErrors: Record<string, string> = {};

        if (!formData.title.trim()) {
            newErrors.title = 'Campaign title is required';
        } else if (formData.title.length > 100) {
            newErrors.title = 'Campaign title must be 100 characters or less';
        }

        if (!formData.description.trim()) {
            newErrors.description = 'Description is required';
        }

        if (!formData.region_id.trim()) {
            newErrors.region_id = 'Location is required';
        }

        if (!formData.categories.trim()) {
            newErrors.categories = 'Category is required';
        }

        if (!formData.start_at) {
            newErrors.start_at = 'Start date is required';
        }

        if (!formData.end_at) {
            newErrors.end_at = 'End date is required';
        }

        if (formData.start_at && formData.end_at) {
            if (formData.end_at.isBefore(formData.start_at)) {
                newErrors.end_at = 'End date must be after start date';
            }
        }

        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        if (!validateForm()) {
            return;
        }

        setIsSubmitting(true);

        try {
            // Payload - backend handles creator_gov_id automatically
            const payload = {
                title: formData.title,
                description: formData.description,
                region_id: parseInt(formData.region_id), // Convert to integer (province code)
                categories: formData.categories,
                start_at: formData.start_at!.format('YYYY-MM-DD'),
                end_at: formData.end_at!.format('YYYY-MM-DD'),
                status: 'draft', // Default status for new campaigns
            };

            console.log('Campaign Payload:', payload);

            const response = await createCampaign(payload);

            console.log('Campaign created successfully:', response);

            const createdCampaignId = response.id;

            // Upload attachments if any files were selected
            if (attachments.length > 0 && createdCampaignId) {
                const filesToUpload = attachments.map((a) => a.file);
                const uploadResult = await uploadAttachments(
                    filesToUpload,
                    'campaign',
                    createdCampaignId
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
                    setErrors((prev) => ({
                        ...prev,
                        submit: `Campaign was created, but ${uploadResult.failed.length} attachment(s) failed to upload: ${uploadResult.failed
                            .map((f) => `${f.file.name}: ${f.error}`)
                            .join(
                                ' '
                            )} You can remove the failed file(s) or open campaign ${createdCampaignId} from the campaign list.`,
                    }));
                    setIsSubmitting(false);
                    return;
                }
            }

            // Navigate back to campaign list only after campaign and attachments succeed.
            navigate('/campaign');
        } catch (error: unknown) {
            console.error('Error creating campaign:', error);
            const axiosError = error as {
                response?: { data?: { message?: string; detail?: string } };
            };
            setErrors((prev) => ({
                ...prev,
                submit:
                    axiosError.response?.data?.message ||
                    axiosError.response?.data?.detail ||
                    'Failed to create campaign. Please try again.',
            }));
            setIsSubmitting(false);
        }
    };

    const handleCancel = () => {
        navigate('/campaign');
    };

    const handleBack = () => {
        navigate('/campaign');
    };

    return (
        <LocalizationProvider dateAdapter={AdapterDayjs}>
            <div className={styles['campaignCreateContainer']}>
                <div className={styles['createMain']}>
                    {/* Header */}
                    <div className={styles['createHeader']}>
                        <button
                            className={styles['backBtn']}
                            onClick={handleBack}
                        >
                            <ArrowBackIcon sx={{ fontSize: 20 }} />
                            <span>Back</span>
                        </button>
                        <h1 className={styles['headerTitle']}>
                            Create New Campaign
                        </h1>
                    </div>

                    {/* Form Card */}
                    <div className={styles['formCard']}>
                        <form onSubmit={handleSubmit}>
                            {/* Campaign Information Section */}
                            <div className={styles['formSection']}>
                                <h2 className={styles['sectionTitle']}>
                                    Campaign Information
                                </h2>

                                {/* Campaign Title */}
                                <div className={styles['formGroup']}>
                                    <label
                                        htmlFor="title"
                                        className={styles['formLabel']}
                                    >
                                        Campaign Title * (Max 100 characters)
                                    </label>
                                    <input
                                        type="text"
                                        id="title"
                                        className={`${styles['formInput']} ${
                                            errors.title
                                                ? styles['inputError']
                                                : ''
                                        }`}
                                        placeholder="Enter campaign title"
                                        value={formData.title}
                                        onChange={(e) =>
                                            handleInputChange(
                                                'title',
                                                e.target.value
                                            )
                                        }
                                        maxLength={100}
                                        required
                                    />
                                    <span
                                        style={{
                                            fontSize: '12px',
                                            color: '#909090',
                                        }}
                                    >
                                        {formData.title.length}/100
                                    </span>
                                    {errors.title && (
                                        <span
                                            className={styles['errorMessage']}
                                        >
                                            {errors.title}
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
                                        placeholder="Enter campaign description"
                                        rows={5}
                                        value={formData.description}
                                        onChange={(e) =>
                                            handleInputChange(
                                                'description',
                                                e.target.value
                                            )
                                        }
                                        required
                                    />
                                    {errors.description && (
                                        <span
                                            className={styles['errorMessage']}
                                        >
                                            {errors.description}
                                        </span>
                                    )}
                                </div>

                                {/* Location and Category Row */}
                                <div className={styles['formRow']}>
                                    <div className={styles['formGroup']}>
                                        <label
                                            htmlFor="region_id"
                                            className={styles['formLabel']}
                                        >
                                            Location *
                                        </label>
                                        <select
                                            id="region_id"
                                            className={`${styles['formSelect']} ${
                                                errors.region_id
                                                    ? styles['inputError']
                                                    : ''
                                            }`}
                                            value={formData.region_id}
                                            onChange={(e) =>
                                                handleInputChange(
                                                    'region_id',
                                                    e.target.value
                                                )
                                            }
                                            required
                                        >
                                            <option value="">
                                                Select a province/city
                                            </option>
                                            {VIETNAM_PROVINCES.map(
                                                (province) => (
                                                    <option
                                                        key={province.code}
                                                        value={province.code}
                                                    >
                                                        {province.name}
                                                    </option>
                                                )
                                            )}
                                        </select>
                                        {errors.region_id && (
                                            <span
                                                className={
                                                    styles['errorMessage']
                                                }
                                            >
                                                {errors.region_id}
                                            </span>
                                        )}
                                    </div>

                                    <div className={styles['formGroup']}>
                                        <label
                                            htmlFor="categories"
                                            className={styles['formLabel']}
                                        >
                                            Category *
                                        </label>
                                        <select
                                            id="categories"
                                            className={`${styles['formSelect']} ${
                                                errors.categories
                                                    ? styles['inputError']
                                                    : ''
                                            }`}
                                            value={formData.categories}
                                            onChange={(e) =>
                                                handleInputChange(
                                                    'categories',
                                                    e.target.value
                                                )
                                            }
                                            required
                                        >
                                            <option value="">
                                                Select a category
                                            </option>
                                            <option value="community">
                                                Community
                                            </option>
                                            <option value="charity">
                                                Charity
                                            </option>
                                            <option value="environment">
                                                Environment
                                            </option>
                                        </select>
                                        {errors.categories && (
                                            <span
                                                className={
                                                    styles['errorMessage']
                                                }
                                            >
                                                {errors.categories}
                                            </span>
                                        )}
                                    </div>
                                </div>

                                {/* Start Date and End Date Row */}
                                <div className={styles['formRow']}>
                                    <div className={styles['formGroup']}>
                                        <label
                                            htmlFor="start_at"
                                            className={styles['formLabel']}
                                        >
                                            Start Date *
                                        </label>
                                        <DatePicker
                                            value={formData.start_at}
                                            onChange={(date) =>
                                                handleDateChange(
                                                    'start_at',
                                                    date
                                                )
                                            }
                                            slotProps={{
                                                textField: {
                                                    placeholder: 'DD/MM/YYYY',
                                                    className: `${styles['formDateInput']} ${
                                                        errors.start_at
                                                            ? styles[
                                                                  'inputError'
                                                              ]
                                                            : ''
                                                    }`,
                                                },
                                            }}
                                        />
                                        {errors.start_at && (
                                            <span
                                                className={
                                                    styles['errorMessage']
                                                }
                                            >
                                                {errors.start_at}
                                            </span>
                                        )}
                                    </div>

                                    <div className={styles['formGroup']}>
                                        <label
                                            htmlFor="end_at"
                                            className={styles['formLabel']}
                                        >
                                            End Date *
                                        </label>
                                        <DatePicker
                                            value={formData.end_at}
                                            onChange={(date) =>
                                                handleDateChange('end_at', date)
                                            }
                                            slotProps={{
                                                textField: {
                                                    placeholder: 'DD/MM/YYYY',
                                                    className: `${styles['formDateInput']} ${
                                                        errors.end_at
                                                            ? styles[
                                                                  'inputError'
                                                              ]
                                                            : ''
                                                    }`,
                                                },
                                            }}
                                        />
                                        {errors.end_at && (
                                            <span
                                                className={
                                                    styles['errorMessage']
                                                }
                                            >
                                                {errors.end_at}
                                            </span>
                                        )}
                                    </div>
                                </div>
                            </div>

                            {/* Attachments Section */}
                            <div className={styles['formSection']}>
                                <h2 className={styles['sectionTitle']}>
                                    Attachments
                                </h2>

                                {/* File Upload */}
                                <div className={styles['fileUploadWrapper']}>
                                    <input
                                        type="file"
                                        id="attachments"
                                        multiple
                                        onChange={handleFileChange}
                                        className={styles['fileInput']}
                                        accept={CAMPAIGN_ATTACHMENT_ACCEPT}
                                    />
                                    <label
                                        htmlFor="attachments"
                                        className={styles['fileUploadLabel']}
                                    >
                                        <span className={styles['uploadIcon']}>
                                            📁
                                        </span>
                                        <span className={styles['uploadText']}>
                                            Click to upload files
                                        </span>
                                        <span className={styles['uploadHint']}>
                                            {
                                                CAMPAIGN_ATTACHMENT_ALLOWED_TYPES_LABEL
                                            }{' '}
                                            only, max 5MB each
                                        </span>
                                    </label>
                                </div>

                                {errors.files && (
                                    <div
                                        className={styles['formGroup']}
                                        style={{
                                            marginTop: '8px',
                                            marginBottom: 0,
                                        }}
                                    >
                                        <span
                                            className={styles['errorMessage']}
                                        >
                                            {errors.files}
                                        </span>
                                    </div>
                                )}

                                {/* Attachments List */}
                                {attachments.length > 0 && (
                                    <div
                                        className={
                                            styles['filePreviewsContainer']
                                        }
                                    >
                                        <h3 className={styles['previewTitle']}>
                                            Uploaded Files
                                        </h3>
                                        <div
                                            className={
                                                styles['filePreviewsGrid']
                                            }
                                        >
                                            {attachments.map(
                                                (attachment, index) => (
                                                    <div
                                                        key={index}
                                                        className={
                                                            styles[
                                                                'filePreviewItem'
                                                            ]
                                                        }
                                                    >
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
                                                        <div
                                                            className={
                                                                styles[
                                                                    'filePreviewInfo'
                                                                ]
                                                            }
                                                        >
                                                            <p
                                                                className={
                                                                    styles[
                                                                        'fileName'
                                                                    ]
                                                                }
                                                            >
                                                                {
                                                                    attachment.preview
                                                                }
                                                            </p>
                                                            <p
                                                                className={
                                                                    styles[
                                                                        'fileSize'
                                                                    ]
                                                                }
                                                            >
                                                                {
                                                                    attachment.size
                                                                }
                                                            </p>
                                                        </div>
                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                removeAttachment(
                                                                    index
                                                                )
                                                            }
                                                            className={
                                                                styles[
                                                                    'removeFileBtn'
                                                                ]
                                                            }
                                                            title="Remove file"
                                                        >
                                                            ✕
                                                        </button>
                                                    </div>
                                                )
                                            )}
                                        </div>
                                    </div>
                                )}
                            </div>

                            {/* Form Actions */}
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
                                        : 'Create Campaign'}
                                </button>
                            </div>

                            {/* Submit Error */}
                            {errors.submit && (
                                <div className={styles['submitError']}>
                                    <span>{errors.submit}</span>
                                </div>
                            )}
                        </form>
                    </div>
                </div>
            </div>
        </LocalizationProvider>
    );
};

export default CampaignCreate;
