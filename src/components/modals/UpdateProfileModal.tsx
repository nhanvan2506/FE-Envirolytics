import Upload from 'lucide-react/dist/esm/icons/upload';
import X from 'lucide-react/dist/esm/icons/x';
import { useEffect, useRef, useState } from 'react';
import CustomSelect from '../CustomSelect';
import { VIETNAM_PROVINCES } from '../../config/vietnam-province';
import { useUser } from '../../context/UserContext';
import apiClient from '../../services/apiClient';
import {
    getFirstFieldError,
    NAME_REQUIREMENT,
    parseBackendValidation,
    PHONE_REQUIREMENT,
    REGION_REQUIREMENT,
    validateName,
    validatePhone,
    validateRegionId,
    type FieldErrors,
} from '../../utils/authValidation';
import styles from './UpdateProfileModal.module.css';

interface UpdateProfileModalProps {
    isOpen: boolean;
    onClose: () => void;
    profile: {
        first_name: string;
        last_name: string;
        email: string;
        phone: string;
        region_id: number | null;
        avatar_url: string | null;
    };
    onUpdateSuccess: (
        updatedProfile: Record<string, unknown> | unknown
    ) => void;
}

type ProfileFormData = {
    first_name: string;
    last_name: string;
    phone: string;
    region_id: number | null;
};

const UpdateProfileModal = ({
    isOpen,
    onClose,
    profile,
    onUpdateSuccess,
}: UpdateProfileModalProps) => {
    const { updateUser } = useUser();
    const [formData, setFormData] = useState<ProfileFormData>({
        first_name: profile.first_name,
        last_name: profile.last_name,
        phone: profile.phone,
        region_id: profile.region_id,
    });
    const [avatar, setAvatar] = useState<File | null>(null);
    const [previewUrl, setPreviewUrl] = useState<string | null>(
        profile.avatar_url
    );
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
    const [success, setSuccess] = useState(false);
    const fileInputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        setFormData({
            first_name: profile.first_name,
            last_name: profile.last_name,
            phone: profile.phone,
            region_id: profile.region_id,
        });
        setPreviewUrl(profile.avatar_url);
        setAvatar(null);
        setError(null);
        setFieldErrors({});
        setSuccess(false);
    }, [profile, isOpen]);

    const clearFieldError = (fieldName: string) => {
        setFieldErrors((previousErrors) => {
            if (!previousErrors[fieldName]) {
                return previousErrors;
            }

            const nextErrors = { ...previousErrors };
            delete nextErrors[fieldName];
            return nextErrors;
        });
    };

    const handleInputChange = (
        e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
    ) => {
        const { name, value } = e.target;
        setFormData((prev) => ({
            ...prev,
            [name]:
                name === 'region_id'
                    ? value
                        ? parseInt(value, 10)
                        : null
                    : value,
        }));
        clearFieldError(name);
        setError(null);
    };

    const handleRegionChange = (value: string) => {
        setFormData((prev) => ({
            ...prev,
            region_id: value ? parseInt(value, 10) : null,
        }));
        clearFieldError('region_id');
        setError(null);
    };

    const handleAvatarSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) {
            return;
        }

        const validTypes = [
            'image/jpeg',
            'image/png',
            'image/gif',
            'image/webp',
            'image/bmp',
            'image/tiff',
        ];

        if (file.type === 'image/svg+xml' || file.name.toLowerCase().endsWith('.svg')) {
            setError('SVG avatars are not allowed.');
            return;
        }

        if (!validTypes.includes(file.type)) {
            setError(
                'Invalid image format. Please upload JPEG, PNG, GIF, WebP, BMP, or TIFF.'
            );
            return;
        }

        if (file.size > 2 * 1024 * 1024) {
            setError('Image size must be 2MB or smaller.');
            return;
        }

        setAvatar(file);
        const reader = new FileReader();
        reader.onloadend = () => {
            setPreviewUrl(reader.result as string);
        };
        reader.readAsDataURL(file);
        setError(null);
    };

    const handleRemoveAvatar = () => {
        setAvatar(null);
        setPreviewUrl(profile.avatar_url);
        if (fileInputRef.current) {
            fileInputRef.current.value = '';
        }
    };

    const validateForm = (): boolean => {
        const nextFieldErrors: FieldErrors = {};
        const firstNameError = validateName(formData.first_name, 'First name');
        const lastNameError = validateName(formData.last_name, 'Last name');
        const phoneError = validatePhone(formData.phone);
        const regionError = validateRegionId(formData.region_id);

        if (firstNameError) {
            nextFieldErrors.first_name = [firstNameError];
        }

        if (lastNameError) {
            nextFieldErrors.last_name = [lastNameError];
        }

        if (phoneError) {
            nextFieldErrors.phone = [phoneError];
        }

        if (regionError) {
            nextFieldErrors.region_id = [regionError];
        }

        setFieldErrors(nextFieldErrors);

        if (Object.keys(nextFieldErrors).length > 0) {
            setError('Please review the highlighted fields.');
            return false;
        }

        return true;
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        if (!validateForm()) {
            return;
        }

        setLoading(true);
        setError(null);
        setSuccess(false);

        try {
            const profileResponse = await apiClient.patch(
                '/auth/users/profile/',
                {
                    first_name: formData.first_name.trim(),
                    last_name: formData.last_name.trim(),
                    phone: formData.phone.trim(),
                    region_id: formData.region_id,
                }
            );

            const profileData = profileResponse.data as Record<string, unknown>;
            let latestProfile = {
                ...profileData,
                avatar_url:
                    (profileData.avatar_url as string) || profile.avatar_url,
            };

            if (avatar) {
                const avatarFormData = new FormData();
                avatarFormData.append('avatar', avatar);

                const avatarResponse = await apiClient.patch(
                    '/auth/users/me/avatar/',
                    avatarFormData,
                    {
                        headers: {
                            'Content-Type': 'multipart/form-data',
                        },
                    }
                );

                latestProfile = {
                    ...latestProfile,
                    ...(avatarResponse.data as Record<string, unknown>),
                };
            }

            updateUser(latestProfile);
            onUpdateSuccess(latestProfile);
            setSuccess(true);

            setTimeout(() => {
                onClose();
            }, 1500);
        } catch (submissionError) {
            const parsedError = parseBackendValidation(
                submissionError,
                'Failed to update profile. Please try again.'
            );

            setFieldErrors(parsedError.fieldErrors);
            setError(
                parsedError.generalErrors.length > 0
                    ? parsedError.generalErrors.join('\n')
                    : parsedError.message
            );
        } finally {
            setLoading(false);
        }
    };

    if (!isOpen) {
        return null;
    }

    const firstNameError = getFirstFieldError(fieldErrors, 'first_name');
    const lastNameError = getFirstFieldError(fieldErrors, 'last_name');
    const phoneError = getFirstFieldError(fieldErrors, 'phone');
    const regionError = getFirstFieldError(fieldErrors, 'region_id');

    return (
        <div className={styles.modalOverlay} onClick={onClose}>
            <div
                className={styles.modalContent}
                onClick={(e) => e.stopPropagation()}
            >
                <div className={styles.modalHeader}>
                    <h2 className={styles.modalTitle}>Edit Profile</h2>
                    <button
                        className={styles.closeBtn}
                        onClick={onClose}
                        disabled={loading}
                    >
                        <X size={24} />
                    </button>
                </div>

                <form
                    onSubmit={handleSubmit}
                    className={styles.form}
                    noValidate
                >
                    {error && (
                        <div className={styles.errorMessage}>{error}</div>
                    )}

                    {success && (
                        <div className={styles.successMessage}>
                            Profile updated successfully!
                        </div>
                    )}

                    <div className={styles.avatarSection}>
                        <label className={styles.avatarLabel}>
                            Profile Picture
                        </label>
                        <div className={styles.avatarContainer}>
                            {previewUrl ? (
                                <img
                                    src={previewUrl}
                                    alt="Avatar preview"
                                    className={styles.avatarPreview}
                                />
                            ) : (
                                <div className={styles.avatarPlaceholder}>
                                    <Upload size={32} />
                                    <span>No image</span>
                                </div>
                            )}
                        </div>

                        <div className={styles.avatarButtonGroup}>
                            <button
                                type="button"
                                className={styles.uploadBtn}
                                onClick={() => fileInputRef.current?.click()}
                                disabled={loading}
                            >
                                <Upload size={16} />
                                <span>Change Picture</span>
                            </button>
                            {previewUrl && avatar && (
                                <button
                                    type="button"
                                    className={styles.removeBtn}
                                    onClick={handleRemoveAvatar}
                                    disabled={loading}
                                >
                                    Remove
                                </button>
                            )}
                        </div>

                        <input
                            ref={fileInputRef}
                            type="file"
                            accept=".png,.jpg,.jpeg,.gif,.webp,.bmp,.tiff,image/png,image/jpeg,image/gif,image/webp,image/bmp,image/tiff"
                            onChange={handleAvatarSelect}
                            className={styles.fileInput}
                        />
                    </div>

                    <div className={styles.formGrid}>
                        <div className={styles.formField}>
                            <label htmlFor="first_name">First Name *</label>
                            <input
                                id="first_name"
                                type="text"
                                name="first_name"
                                value={formData.first_name}
                                onChange={handleInputChange}
                                placeholder="Enter first name"
                                disabled={loading}
                                aria-invalid={Boolean(firstNameError)}
                                required
                                maxLength={50}
                            />
                            <div className={styles.fieldMeta}>
                                <div className={styles.fieldHelperText}>
                                    {NAME_REQUIREMENT}
                                </div>
                                {firstNameError && (
                                    <div className={styles.fieldErrorText}>
                                        {firstNameError}
                                    </div>
                                )}
                            </div>
                        </div>

                        <div className={styles.formField}>
                            <label htmlFor="last_name">Last Name *</label>
                            <input
                                id="last_name"
                                type="text"
                                name="last_name"
                                value={formData.last_name}
                                onChange={handleInputChange}
                                placeholder="Enter last name"
                                disabled={loading}
                                aria-invalid={Boolean(lastNameError)}
                                required
                                maxLength={50}
                            />
                            <div className={styles.fieldMeta}>
                                <div className={styles.fieldHelperText}>
                                    {NAME_REQUIREMENT}
                                </div>
                                {lastNameError && (
                                    <div className={styles.fieldErrorText}>
                                        {lastNameError}
                                    </div>
                                )}
                            </div>
                        </div>

                        <div className={styles.formField}>
                            <label htmlFor="phone">Phone Number</label>
                            <input
                                id="phone"
                                type="tel"
                                name="phone"
                                value={formData.phone}
                                onChange={handleInputChange}
                                placeholder="Enter phone number"
                                disabled={loading}
                                aria-invalid={Boolean(phoneError)}
                                required
                            />
                            <div className={styles.fieldMeta}>
                                <div className={styles.fieldHelperText}>
                                    {PHONE_REQUIREMENT}
                                </div>
                                {phoneError && (
                                    <div className={styles.fieldErrorText}>
                                        {phoneError}
                                    </div>
                                )}
                            </div>
                        </div>

                        <div className={styles.formField}>
                            <label htmlFor="region_id">Location</label>
                            <CustomSelect
                                name="region_id"
                                value={formData.region_id ?? ''}
                                onChange={handleRegionChange}
                                disabled={loading}
                                placeholder="Select a location"
                                options={VIETNAM_PROVINCES.map((province) => ({
                                    value: String(province.code),
                                    label: province.name,
                                }))}
                                ariaLabel="Profile location"
                                invalid={Boolean(regionError)}
                            />
                            <div className={styles.fieldMeta}>
                                <div className={styles.fieldHelperText}>
                                    {REGION_REQUIREMENT}
                                </div>
                                {regionError && (
                                    <div className={styles.fieldErrorText}>
                                        {regionError}
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>

                    <div className={styles.buttonGroup}>
                        <button
                            type="button"
                            className={styles.cancelBtn}
                            onClick={onClose}
                            disabled={loading}
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            className={styles.submitBtn}
                            disabled={loading}
                        >
                            {loading ? 'Saving...' : 'Save Changes'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default UpdateProfileModal;
