import X from 'lucide-react/dist/esm/icons/x';
import { useEffect, useState } from 'react';
import apiClient from '../../services/apiClient';
import {
    getErrorStatus,
    getFirstFieldError,
    parseBackendValidation,
    PASSWORD_REQUIREMENT,
    validatePassword,
    type FieldErrors,
} from '../../utils/authValidation';
import styles from './UpdateProfileModal.module.css';

interface ChangePasswordModalProps {
    isOpen: boolean;
    onClose: () => void;
}

type ChangePasswordFormData = {
    current_password: string;
    password: string;
    confirm_password: string;
};

const INITIAL_FORM_DATA: ChangePasswordFormData = {
    current_password: '',
    password: '',
    confirm_password: '',
};

const ChangePasswordModal = ({ isOpen, onClose }: ChangePasswordModalProps) => {
    const [formData, setFormData] =
        useState<ChangePasswordFormData>(INITIAL_FORM_DATA);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
    const [success, setSuccess] = useState(false);

    useEffect(() => {
        if (!isOpen) {
            return;
        }

        setFormData(INITIAL_FORM_DATA);
        setError(null);
        setFieldErrors({});
        setSuccess(false);
    }, [isOpen]);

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

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const { name, value } = e.target;

        setFormData((previousFormData) => ({
            ...previousFormData,
            [name]: value,
        }));
        clearFieldError(name);
        if (name === 'password' || name === 'confirm_password') {
            clearFieldError('confirm_password');
        }
        setError(null);
    };

    const validateForm = (): boolean => {
        const nextFieldErrors: FieldErrors = {};
        const currentPasswordError = validatePassword(
            formData.current_password
        );
        const passwordError = validatePassword(formData.password);

        if (currentPasswordError) {
            nextFieldErrors.current_password = [currentPasswordError];
        }

        if (passwordError) {
            nextFieldErrors.password = [passwordError];
        }

        if (!formData.confirm_password) {
            nextFieldErrors.confirm_password = [
                'Please confirm your password.',
            ];
        } else if (formData.password !== formData.confirm_password) {
            nextFieldErrors.confirm_password = ['Passwords do not match.'];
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
            await apiClient.post('/auth/users/me/password/', formData);
            setSuccess(true);
            setFormData(INITIAL_FORM_DATA);

            setTimeout(() => {
                onClose();
            }, 1500);
        } catch (submissionError) {
            const parsedError = parseBackendValidation(
                submissionError,
                'Failed to change password. Please try again.'
            );

            console.error('Failed to change password:', {
                status: getErrorStatus(submissionError),
            });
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

    const currentPasswordError = getFirstFieldError(
        fieldErrors,
        'current_password'
    );
    const passwordError = getFirstFieldError(fieldErrors, 'password');
    const confirmPasswordError = getFirstFieldError(
        fieldErrors,
        'confirm_password'
    );

    return (
        <div className={styles.modalOverlay} onClick={onClose}>
            <div
                className={styles.passwordModalContent}
                onClick={(event) => event.stopPropagation()}
            >
                <div className={styles.modalHeader}>
                    <h2 className={styles.modalTitle}>Change Password</h2>
                    <button
                        type="button"
                        className={styles.closeBtn}
                        onClick={onClose}
                        disabled={loading}
                        aria-label="Close change password modal"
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
                            Password changed successfully!
                        </div>
                    )}

                    <div className={styles.passwordFormGrid}>
                        <div className={styles.formField}>
                            <label htmlFor="current_password">
                                Current Password *
                            </label>
                            <input
                                id="current_password"
                                type="password"
                                name="current_password"
                                value={formData.current_password}
                                onChange={handleInputChange}
                                placeholder="Enter current password"
                                disabled={loading}
                                autoComplete="current-password"
                                aria-invalid={Boolean(currentPasswordError)}
                                required
                            />
                            {currentPasswordError && (
                                <div className={styles.fieldErrorText}>
                                    {currentPasswordError}
                                </div>
                            )}
                        </div>

                        <div className={styles.formField}>
                            <label htmlFor="new_password">New Password *</label>
                            <input
                                id="new_password"
                                type="password"
                                name="password"
                                value={formData.password}
                                onChange={handleInputChange}
                                placeholder="Enter new password"
                                disabled={loading}
                                autoComplete="new-password"
                                aria-invalid={Boolean(passwordError)}
                                required
                            />
                            <div className={styles.fieldMeta}>
                                <div className={styles.fieldHelperText}>
                                    {PASSWORD_REQUIREMENT}
                                </div>
                                {passwordError && (
                                    <div className={styles.fieldErrorText}>
                                        {passwordError}
                                    </div>
                                )}
                            </div>
                        </div>

                        <div className={styles.formField}>
                            <label htmlFor="confirm_password">
                                Confirm New Password *
                            </label>
                            <input
                                id="confirm_password"
                                type="password"
                                name="confirm_password"
                                value={formData.confirm_password}
                                onChange={handleInputChange}
                                placeholder="Confirm new password"
                                disabled={loading}
                                autoComplete="new-password"
                                aria-invalid={Boolean(confirmPasswordError)}
                                required
                            />
                            {confirmPasswordError && (
                                <div className={styles.fieldErrorText}>
                                    {confirmPasswordError}
                                </div>
                            )}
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
                            {loading ? 'Changing...' : 'Change Password'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default ChangePasswordModal;
