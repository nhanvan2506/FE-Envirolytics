import { Eye, EyeOff } from 'lucide-react';
import { useMemo, useState, type ChangeEvent, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import full_logo from '../../../assets/full_logo-optimized.png';
import ThemeToggle from '../../../components/ThemeToggle';
import { confirmPasswordReset } from '../../../services/authService';
import {
    getFirstFieldError,
    parseBackendValidation,
    validateEmail,
    validatePassword,
    type FieldErrors,
} from '../../../utils/authValidation';
import './ResetPassword.css';

type ResetPasswordFormState = {
    password: string;
    confirmPassword: string;
};

const INITIAL_FORM_DATA: ResetPasswordFormState = {
    password: '',
    confirmPassword: '',
};

const PASSWORD_REQUIREMENTS = [
    {
        label: '8-128 characters',
        isMet: (value: string) => value.length >= 8 && value.length <= 128,
    },
    {
        label: 'At least one uppercase letter',
        isMet: (value: string) => /[A-Z]/.test(value),
    },
    {
        label: 'At least one number',
        isMet: (value: string) => /\d/.test(value),
    },
    {
        label: 'At least one special character',
        isMet: (value: string) => /[^A-Za-z0-9\s]/.test(value),
    },
];

function ResetPassword() {
    const navigate = useNavigate();
    const location = useLocation();
    const searchParams = useMemo(
        () => new URLSearchParams(location.search),
        [location.search]
    );

    const email = useMemo(
        () => searchParams.get('email')?.trim() ?? '',
        [searchParams]
    );
    const token = useMemo(
        () => searchParams.get('token')?.trim() ?? '',
        [searchParams]
    );

    const [formData, setFormData] =
        useState<ResetPasswordFormState>(INITIAL_FORM_DATA);
    const [error, setError] = useState('');
    const [successMessage, setSuccessMessage] = useState('');
    const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
    const [submitting, setSubmitting] = useState(false);
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);
    const [confirmPasswordTouched, setConfirmPasswordTouched] = useState(false);

    const hasResetContext = email.length > 0 && token.length > 0;
    const resetContextMessage = hasResetContext
        ? ''
        : 'Reset link is invalid or incomplete. Request a new password reset link.';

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

    const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
        const { name, value } = event.target;
        const normalizedFieldName =
            name === 'confirmPassword' ? 'confirm_password' : name;

        setFormData((previousValue) => ({
            ...previousValue,
            [name]: value,
        }));

        clearFieldError(normalizedFieldName);
        if (name === 'password' || name === 'confirmPassword') {
            clearFieldError('confirm_password');
        }
        setError('');
        setSuccessMessage('');
    };

    const handleConfirmPasswordBlur = () => {
        setConfirmPasswordTouched(true);
    };

    const validateForm = (): boolean => {
        const nextFieldErrors: FieldErrors = {};
        const emailError = validateEmail(email);
        const passwordError = validatePassword(formData.password);

        if (!email) {
            nextFieldErrors.email = ['Reset email is missing from link.'];
        } else if (emailError) {
            nextFieldErrors.email = [emailError];
        }

        if (!token) {
            nextFieldErrors.token = ['Reset token is missing from link.'];
        }

        if (passwordError) {
            nextFieldErrors.password = [passwordError];
        }

        if (!formData.confirmPassword) {
            nextFieldErrors.confirm_password = [
                'Please confirm your password.',
            ];
        } else if (formData.password !== formData.confirmPassword) {
            nextFieldErrors.confirm_password = ['Passwords do not match.'];
        }

        setFieldErrors(nextFieldErrors);

        if (Object.keys(nextFieldErrors).length > 0) {
            const hasContextError = Boolean(
                nextFieldErrors.email || nextFieldErrors.token
            );
            setError(
                hasContextError
                    ? 'Reset link is invalid or incomplete. Request a new password reset link.'
                    : 'Please review highlighted fields.'
            );
            return false;
        }

        return true;
    };

    const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();

        if (submitting) {
            return;
        }

        setError('');
        setSuccessMessage('');

        if (!validateForm()) {
            return;
        }

        setSubmitting(true);

        try {
            const response = await confirmPasswordReset(
                email,
                token,
                formData.password,
                formData.confirmPassword
            );

            setSuccessMessage(response.detail);
            window.setTimeout(() => {
                navigate('/login', {
                    replace: true,
                    state: {
                        email,
                        message: 'Password reset successfully. Please sign in.',
                    },
                });
            }, 1200);
        } catch (resetError) {
            const parsedError = parseBackendValidation(
                resetError,
                'Unable to reset password.'
            );

            setFieldErrors(parsedError.fieldErrors);
            setError(
                parsedError.generalErrors.length > 0
                    ? parsedError.generalErrors.join('\n')
                    : parsedError.message
            );
        } finally {
            setSubmitting(false);
        }
    };

    const emailError = getFirstFieldError(fieldErrors, 'email');
    const passwordError = getFirstFieldError(fieldErrors, 'password');
    const confirmPasswordError = getFirstFieldError(
        fieldErrors,
        'confirm_password'
    );

    const passwordRequirements = PASSWORD_REQUIREMENTS.map((requirement) => ({
        ...requirement,
        isSatisfied: requirement.isMet(formData.password),
    }));
    const isConfirmPasswordMatching =
        formData.confirmPassword.length > 0 &&
        formData.password === formData.confirmPassword;
    const confirmPasswordMismatchError =
        confirmPasswordTouched &&
        formData.confirmPassword.length > 0 &&
        !isConfirmPasswordMatching
            ? 'Passwords do not match.'
            : null;
    const displayedConfirmPasswordError =
        confirmPasswordError ?? confirmPasswordMismatchError;
    const showConfirmPasswordSuccess =
        displayedConfirmPasswordError === null && isConfirmPasswordMatching;

    return (
        <div className="reset-password">
            <div className="auth-theme-toggle">
                <ThemeToggle />
            </div>
            <div className="reset-password-wrapper">
                <div className="reset-password-header">
                    <div className="reset-password-logo">
                        <Link to="/">
                            <img src={full_logo} alt="Envirolytics Logo" />
                        </Link>
                    </div>
                </div>

                <div className="reset-password-content">
                    <form
                        className="reset-password-form"
                        onSubmit={handleSubmit}
                        noValidate
                    >
                        <div className="reset-password-title">
                            Reset your password
                        </div>
                        <div className="reset-password-subtitle">
                            Enter a new password for your account.
                        </div>

                        {resetContextMessage && (
                            <div className="error-message reset-password-context-message">
                                {resetContextMessage}
                            </div>
                        )}

                        <div className="text-field">
                            <label
                                className="register-label"
                                htmlFor="reset-password-email"
                            >
                                Email
                            </label>
                            <input
                                id="reset-password-email"
                                type="email"
                                className="text-field-input text-field-input--readonly"
                                value={email}
                                disabled
                                readOnly
                                aria-invalid={Boolean(emailError)}
                            />
                            {emailError && (
                                <div className="field-meta">
                                    <div className="field-error-text">
                                        {emailError}
                                    </div>
                                </div>
                            )}
                        </div>

                        <div className="password-field">
                            <label
                                className="register-label"
                                htmlFor="reset-password-new-password"
                            >
                                New Password
                            </label>
                            <div className="password-input-wrapper">
                                <input
                                    id="reset-password-new-password"
                                    type={showPassword ? 'text' : 'password'}
                                    name="password"
                                    className="password-field-input"
                                    placeholder="Enter your new password"
                                    value={formData.password}
                                    onChange={handleChange}
                                    autoComplete="new-password"
                                    aria-invalid={Boolean(passwordError)}
                                    required
                                />
                                <button
                                    type="button"
                                    className="password-toggle-button"
                                    onClick={() =>
                                        setShowPassword(
                                            (previousValue) => !previousValue
                                        )
                                    }
                                    aria-label={
                                        showPassword
                                            ? 'Hide password'
                                            : 'Show password'
                                    }
                                    aria-pressed={showPassword}
                                >
                                    {showPassword ? (
                                        <EyeOff
                                            className="password-toggle-icon"
                                            aria-hidden="true"
                                        />
                                    ) : (
                                        <Eye
                                            className="password-toggle-icon"
                                            aria-hidden="true"
                                        />
                                    )}
                                </button>
                            </div>
                            <div
                                className="password-checklist"
                                aria-live="polite"
                            >
                                {passwordRequirements.map((requirement) => (
                                    <div
                                        key={requirement.label}
                                        className={`password-checklist-item${
                                            requirement.isSatisfied
                                                ? ' password-checklist-item--met'
                                                : ''
                                        }`}
                                    >
                                        <span
                                            className="password-checklist-icon"
                                            aria-hidden="true"
                                        >
                                            {requirement.isSatisfied
                                                ? '✓'
                                                : '○'}
                                        </span>
                                        <span>{requirement.label}</span>
                                    </div>
                                ))}
                            </div>
                            {passwordError && (
                                <div className="field-meta">
                                    <div className="field-error-text">
                                        {passwordError}
                                    </div>
                                </div>
                            )}
                        </div>

                        <div className="confirm-password-field">
                            <label
                                className="register-label"
                                htmlFor="reset-password-confirm-password"
                            >
                                Confirm Password
                            </label>
                            <div className="password-input-wrapper">
                                <input
                                    id="reset-password-confirm-password"
                                    type={
                                        showConfirmPassword
                                            ? 'text'
                                            : 'password'
                                    }
                                    name="confirmPassword"
                                    className={`confirm-password-input${
                                        displayedConfirmPasswordError
                                            ? ' confirm-password-input--error'
                                            : ''
                                    }${
                                        showConfirmPasswordSuccess
                                            ? ' confirm-password-input--success'
                                            : ''
                                    }`}
                                    placeholder="Confirm your new password"
                                    value={formData.confirmPassword}
                                    onChange={handleChange}
                                    onBlur={handleConfirmPasswordBlur}
                                    autoComplete="new-password"
                                    aria-invalid={Boolean(
                                        displayedConfirmPasswordError
                                    )}
                                    required
                                />
                                <button
                                    type="button"
                                    className="password-toggle-button"
                                    onClick={() =>
                                        setShowConfirmPassword(
                                            (previousValue) => !previousValue
                                        )
                                    }
                                    aria-label={
                                        showConfirmPassword
                                            ? 'Hide confirm password'
                                            : 'Show confirm password'
                                    }
                                    aria-pressed={showConfirmPassword}
                                >
                                    {showConfirmPassword ? (
                                        <EyeOff
                                            className="password-toggle-icon"
                                            aria-hidden="true"
                                        />
                                    ) : (
                                        <Eye
                                            className="password-toggle-icon"
                                            aria-hidden="true"
                                        />
                                    )}
                                </button>
                            </div>
                            {(displayedConfirmPasswordError ||
                                showConfirmPasswordSuccess) && (
                                <div className="field-meta">
                                    {displayedConfirmPasswordError && (
                                        <div className="field-error-text">
                                            {displayedConfirmPasswordError}
                                        </div>
                                    )}
                                    {showConfirmPasswordSuccess && (
                                        <div className="field-success-text">
                                            <span
                                                className="field-success-icon"
                                                aria-hidden="true"
                                            >
                                                ✓
                                            </span>
                                            <span>Passwords match.</span>
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>

                        {error && <div className="error-message">{error}</div>}
                        {successMessage && (
                            <div className="success-message">
                                {successMessage}
                            </div>
                        )}

                        <button
                            type="submit"
                            className="btn-primary"
                            disabled={submitting || !hasResetContext}
                        >
                            {submitting ? 'Updating...' : 'Update Password'}
                        </button>

                        <div className="reset-password-login-link">
                            Remember your password?{' '}
                            <Link to="/login">Sign in</Link>
                        </div>
                    </form>
                </div>
            </div>
        </div>
    );
}

export default ResetPassword;
