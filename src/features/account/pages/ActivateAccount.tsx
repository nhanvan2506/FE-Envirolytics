import { useMemo, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import full_logo from '../../../assets/full_logo-optimized.png';
import ThemeToggle from '../../../components/ThemeToggle';
import {
    confirmAccountActivation,
    resendAccountActivation,
} from '../../../services/authService';
import {
    getFirstFieldError,
    parseBackendValidation,
    validateEmail,
    type FieldErrors,
} from '../../../utils/authValidation';
import './Login.css';

type LocationState = {
    email?: string;
    message?: string;
};

function ActivateAccount() {
    const navigate = useNavigate();
    const location = useLocation();
    const locationState = location.state as LocationState | null;
    const initialEmail = useMemo(
        () => locationState?.email?.trim() ?? '',
        [locationState]
    );

    const [email, setEmail] = useState(initialEmail);
    const [otpCode, setOtpCode] = useState('');
    const [error, setError] = useState(locationState?.message?.trim() ?? '');
    const [successMessage, setSuccessMessage] = useState('');
    const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
    const [submitting, setSubmitting] = useState(false);
    const [resending, setResending] = useState(false);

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

    const validateForm = (): boolean => {
        const nextFieldErrors: FieldErrors = {};
        const normalizedEmail = email.trim();
        const emailError = validateEmail(normalizedEmail);

        if (emailError) {
            nextFieldErrors.email = [emailError];
        }

        if (!otpCode.trim()) {
            nextFieldErrors.otp_code = ['OTP code is required.'];
        } else if (!/^\d{6}$/.test(otpCode.trim())) {
            nextFieldErrors.otp_code = ['OTP code must be a 6-digit number.'];
        }

        setFieldErrors(nextFieldErrors);
        if (Object.keys(nextFieldErrors).length > 0) {
            setError('Please review highlighted fields.');
            return false;
        }

        return true;
    };

    const handleConfirm = async (event: React.FormEvent<HTMLFormElement>) => {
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
            const response = await confirmAccountActivation(email, otpCode);
            setSuccessMessage(response.detail);
            window.setTimeout(() => {
                navigate('/login', {
                    replace: true,
                    state: {
                        email: email.trim(),
                        message:
                            'Account activated successfully. Please sign in.',
                    },
                });
            }, 1200);
        } catch (activationError) {
            const parsedError = parseBackendValidation(
                activationError,
                'Activation failed. Please try again.'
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

    const handleResend = async () => {
        setError('');
        setSuccessMessage('');
        setFieldErrors({});

        const emailError = validateEmail(email.trim());
        if (emailError) {
            setFieldErrors({ email: [emailError] });
            setError(
                'Please enter a valid email before requesting a new code.'
            );
            return;
        }

        setResending(true);

        try {
            const response = await resendAccountActivation(email);
            setSuccessMessage(response.detail);
        } catch (resendError) {
            const parsedError = parseBackendValidation(
                resendError,
                'Unable to resend activation code.'
            );
            setFieldErrors(parsedError.fieldErrors);
            setError(
                parsedError.generalErrors.length > 0
                    ? parsedError.generalErrors.join('\n')
                    : parsedError.message
            );
        } finally {
            setResending(false);
        }
    };

    const emailError = getFirstFieldError(fieldErrors, 'email');
    const otpCodeError = getFirstFieldError(fieldErrors, 'otp_code');

    return (
        <div className="login">
            <div className="login-theme-toggle">
                <ThemeToggle />
            </div>
            <div className="login-left">
                <Link to="/">
                    <div className="login-image">
                        <img src={full_logo} alt="Envirolytics" />
                    </div>
                </Link>
            </div>

            <div className="login-right">
                <div className="login-subtitle">Activate your account</div>

                <form
                    className="login-form"
                    onSubmit={handleConfirm}
                    noValidate
                >
                    <div className="login-helper-text">
                        Enter the 6-digit code sent to your email address to
                        finish registration.
                    </div>

                    <label
                        className="login-label-username"
                        htmlFor="activate-email"
                    >
                        Email
                    </label>
                    <input
                        id="activate-email"
                        className="text-field-input"
                        type="email"
                        placeholder="Enter your email"
                        value={email}
                        onChange={(event) => {
                            setEmail(event.target.value);
                            clearFieldError('email');
                            setError('');
                            setSuccessMessage('');
                        }}
                        aria-invalid={Boolean(emailError)}
                        required
                    />
                    {emailError && (
                        <div className="field-meta">
                            <div className="field-error-text">{emailError}</div>
                        </div>
                    )}

                    <label
                        className="login-label-password"
                        htmlFor="activate-otp-code"
                    >
                        OTP Code
                    </label>
                    <input
                        id="activate-otp-code"
                        className="password-field-input"
                        type="text"
                        inputMode="numeric"
                        maxLength={6}
                        placeholder="Enter the 6-digit code"
                        value={otpCode}
                        onChange={(event) => {
                            const nextValue = event.target.value
                                .replace(/\D/g, '')
                                .slice(0, 6);
                            setOtpCode(nextValue);
                            clearFieldError('otp_code');
                            setError('');
                            setSuccessMessage('');
                        }}
                        aria-invalid={Boolean(otpCodeError)}
                        required
                    />
                    {otpCodeError && (
                        <div className="field-meta">
                            <div className="field-error-text">
                                {otpCodeError}
                            </div>
                        </div>
                    )}

                    <button
                        className="btn-primary"
                        type="submit"
                        disabled={submitting}
                    >
                        {submitting ? 'Activating...' : 'Activate account'}
                    </button>

                    <button
                        className="btn-secondary"
                        type="button"
                        onClick={handleResend}
                        disabled={resending}
                    >
                        {resending ? 'Sending...' : 'Resend code'}
                    </button>

                    {successMessage && (
                        <div className="success-message">{successMessage}</div>
                    )}
                    {error && <div className="error-message">{error}</div>}

                    <div className="login-register-link">
                        Already activated?{' '}
                        <Link to="/login">Back to login</Link>
                    </div>
                </form>
            </div>
        </div>
    );
}

export default ActivateAccount;
