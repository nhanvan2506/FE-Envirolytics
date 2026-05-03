import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import dayjs, { type Dayjs } from 'dayjs';
import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { VIETNAM_PROVINCES } from '../../../config/vietnam-province';
import { getCampaign, updateCampaign } from '../../../services/campaignService';
import styles from './CampaignCreate.module.css';

interface CampaignFormData {
    title: string;
    description: string;
    region_id: string;
    categories: string;
    start_at: Dayjs | null;
    end_at: Dayjs | null;
}

const CampaignEdit: React.FC = () => {
    const { campaignId } = useParams<{ campaignId: string }>();
    const navigate = useNavigate();
    const [formData, setFormData] = useState<CampaignFormData>({
        title: '',
        description: '',
        region_id: '',
        categories: '',
        start_at: null,
        end_at: null,
    });
    const [errors, setErrors] = useState<Record<string, string>>({});
    const [loading, setLoading] = useState(true);
    const [isSubmitting, setIsSubmitting] = useState(false);

    useEffect(() => {
        const loadPage = async () => {
            if (!campaignId) return;

            try {
                setLoading(true);
                const campaign = await getCampaign(campaignId);
                setFormData({
                    title: campaign.title ?? '',
                    description: campaign.description ?? '',
                    region_id: String(campaign.region_id ?? ''),
                    categories: campaign.categories ?? '',
                    start_at: campaign.start_at
                        ? dayjs(campaign.start_at)
                        : null,
                    end_at: campaign.end_at ? dayjs(campaign.end_at) : null,
                });
            } catch (error) {
                console.error('Failed to load campaign edit data:', error);
                setErrors({ submit: 'Failed to load campaign edit data.' });
            } finally {
                setLoading(false);
            }
        };

        void loadPage();
    }, [campaignId]);

    const handleInputChange = (
        field: keyof CampaignFormData,
        value: string
    ) => {
        setFormData((prev) => ({ ...prev, [field]: value }));
        if (errors[field]) setErrors((prev) => ({ ...prev, [field]: '' }));
    };

    const handleDateChange = (
        field: 'start_at' | 'end_at',
        date: Dayjs | null
    ) => {
        setFormData((prev) => ({ ...prev, [field]: date }));
        if (errors[field]) setErrors((prev) => ({ ...prev, [field]: '' }));
    };

    const validateForm = () => {
        const nextErrors: Record<string, string> = {};
        if (!formData.title.trim())
            nextErrors.title = 'Campaign title is required';
        if (!formData.description.trim())
            nextErrors.description = 'Description is required';
        if (!formData.region_id.trim())
            nextErrors.region_id = 'Location is required';
        if (!formData.categories.trim())
            nextErrors.categories = 'Category is required';
        if (!formData.start_at) nextErrors.start_at = 'Start date is required';
        if (!formData.end_at) nextErrors.end_at = 'End date is required';
        if (
            formData.start_at &&
            formData.end_at &&
            formData.end_at.isBefore(formData.start_at)
        ) {
            nextErrors.end_at = 'End date must be after start date';
        }
        setErrors(nextErrors);
        return Object.keys(nextErrors).length === 0;
    };

    const handleSubmit = async (event: React.FormEvent) => {
        event.preventDefault();
        if (!campaignId || !validateForm()) return;

        try {
            setIsSubmitting(true);
            await updateCampaign(campaignId, {
                title: formData.title.trim(),
                description: formData.description.trim(),
                region_id: Number(formData.region_id),
                categories: formData.categories,
                start_at: formData.start_at!.format('YYYY-MM-DD'),
                end_at: formData.end_at!.format('YYYY-MM-DD'),
            });
            navigate(`/campaign/${campaignId}`);
        } catch (error: unknown) {
            const axiosError = error as {
                response?: { data?: { detail?: string; message?: string } };
            };
            setErrors((prev) => ({
                ...prev,
                submit:
                    axiosError.response?.data?.detail ||
                    axiosError.response?.data?.message ||
                    'Failed to update campaign.',
            }));
        } finally {
            setIsSubmitting(false);
        }
    };

    if (loading) {
        return (
            <div className={styles.campaignCreateContainer}>
                <div className={styles.createMain}>Loading campaign...</div>
            </div>
        );
    }

    return (
        <LocalizationProvider dateAdapter={AdapterDayjs}>
            <div className={styles.campaignCreateContainer}>
                <div className={styles.createMain}>
                    <div className={styles.createHeader}>
                        <button
                            className={styles.backBtn}
                            onClick={() => navigate(`/campaign/${campaignId}`)}
                            type="button"
                        >
                            <ArrowBackIcon sx={{ fontSize: 20 }} />
                            <span>Back</span>
                        </button>
                        <h1 className={styles.headerTitle}>Edit Campaign</h1>
                    </div>
                    <div className={styles.formCard}>
                        <form onSubmit={handleSubmit}>
                            <div className={styles.formSection}>
                                <h2 className={styles.sectionTitle}>
                                    Campaign Information
                                </h2>
                                <div className={styles.formGroup}>
                                    <label
                                        htmlFor="title"
                                        className={styles.formLabel}
                                    >
                                        Campaign Title *
                                    </label>
                                    <input
                                        id="title"
                                        className={`${styles.formInput} ${errors.title ? styles.inputError : ''}`}
                                        value={formData.title}
                                        onChange={(event) =>
                                            handleInputChange(
                                                'title',
                                                event.target.value
                                            )
                                        }
                                    />
                                    {errors.title && (
                                        <span className={styles.errorMessage}>
                                            {errors.title}
                                        </span>
                                    )}
                                </div>
                                <div className={styles.formGroup}>
                                    <label
                                        htmlFor="description"
                                        className={styles.formLabel}
                                    >
                                        Description *
                                    </label>
                                    <textarea
                                        id="description"
                                        className={`${styles.formTextarea} ${errors.description ? styles.inputError : ''}`}
                                        rows={5}
                                        value={formData.description}
                                        onChange={(event) =>
                                            handleInputChange(
                                                'description',
                                                event.target.value
                                            )
                                        }
                                    />
                                    {errors.description && (
                                        <span className={styles.errorMessage}>
                                            {errors.description}
                                        </span>
                                    )}
                                </div>
                                <div className={styles.formRow}>
                                    <div className={styles.formGroup}>
                                        <label
                                            htmlFor="region_id"
                                            className={styles.formLabel}
                                        >
                                            Location *
                                        </label>
                                        <select
                                            id="region_id"
                                            className={`${styles.formSelect} ${errors.region_id ? styles.inputError : ''}`}
                                            value={formData.region_id}
                                            onChange={(event) =>
                                                handleInputChange(
                                                    'region_id',
                                                    event.target.value
                                                )
                                            }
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
                                                className={styles.errorMessage}
                                            >
                                                {errors.region_id}
                                            </span>
                                        )}
                                    </div>
                                    <div className={styles.formGroup}>
                                        <label
                                            htmlFor="categories"
                                            className={styles.formLabel}
                                        >
                                            Category *
                                        </label>
                                        <select
                                            id="categories"
                                            className={`${styles.formSelect} ${errors.categories ? styles.inputError : ''}`}
                                            value={formData.categories}
                                            onChange={(event) =>
                                                handleInputChange(
                                                    'categories',
                                                    event.target.value
                                                )
                                            }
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
                                                className={styles.errorMessage}
                                            >
                                                {errors.categories}
                                            </span>
                                        )}
                                    </div>
                                </div>
                                <div className={styles.formRow}>
                                    <div className={styles.formGroup}>
                                        <label className={styles.formLabel}>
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
                                        />
                                        {errors.start_at && (
                                            <span
                                                className={styles.errorMessage}
                                            >
                                                {errors.start_at}
                                            </span>
                                        )}
                                    </div>
                                    <div className={styles.formGroup}>
                                        <label className={styles.formLabel}>
                                            End Date *
                                        </label>
                                        <DatePicker
                                            value={formData.end_at}
                                            onChange={(date) =>
                                                handleDateChange('end_at', date)
                                            }
                                        />
                                        {errors.end_at && (
                                            <span
                                                className={styles.errorMessage}
                                            >
                                                {errors.end_at}
                                            </span>
                                        )}
                                    </div>
                                </div>
                            </div>
                            <div className={styles.formActions}>
                                <button
                                    type="button"
                                    className={styles.cancelBtn}
                                    onClick={() =>
                                        navigate(`/campaign/${campaignId}`)
                                    }
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    className={styles.submitBtn}
                                    disabled={isSubmitting}
                                >
                                    {isSubmitting
                                        ? 'Saving...'
                                        : 'Save Changes'}
                                </button>
                            </div>
                            {errors.submit && (
                                <div className={styles.submitError}>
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

export default CampaignEdit;
