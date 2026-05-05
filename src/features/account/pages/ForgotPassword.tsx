import { useState } from 'react';
import { Link } from 'react-router-dom';
import full_logo from '../../../assets/full_logo-optimized.png';
import ThemeToggle from '../../../components/ThemeToggle';
import { requestPasswordReset } from '../../../services/authService';
import {
    getFirstFieldError,
    parseBackendValidation,
    validateEmail,
    type FieldErrors,
} from '../../../utils/authValidation';
import './Login.css';

function ForgotPassword() {
    const [email, setEmail] = useState('');
    const [error, setError] = useState('');
    const [successMessage, setSuccessMessage] = useState('');
    const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
    const [submitting, setSubmitting] = useState(false);

    const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault();

        if (submitting) {
            return;
        }

        const normalizedEmail = email.trim();
        const emailError = validateEmail(normalizedEmail);
        setError('');
        setSuccessMessage('');

        if (emailError) {
            setFieldErrors({ email: [emailError] });
            setError('Please review highlighted fields.');
            return;
        }

        setFieldErrors({});
        setSubmitting(true);

        try {
            const response = await requestPasswordReset(normalizedEmail);
            setSuccessMessage(response.detail);
        } catch (requestError) {
            const parsedError = parseBackendValidation(
                requestError,
                'Unable to request password reset.'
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
                <div className="login-subtitle">Forgot your password?</div>

                <form className="login-form" onSubmit={handleSubmit} noValidate>
                    <div className="login-helper-text">
                        Enter your email address and we will send you a reset
                        link.
                    </div>

                    <label
                        className="login-label-username"
                        htmlFor="forgot-password-email"
                    >
                        Email
                    </label>
                    <input
                        id="forgot-password-email"
                        className="text-field-input"
                        type="email"
                        placeholder="Enter your email"
                        value={email}
                        onChange={(event) => {
                            setEmail(event.target.value);
                            setFieldErrors({});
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

                    <button
                        className="btn-primary"
                        type="submit"
                        disabled={submitting}
                    >
                        {submitting ? 'Sending...' : 'Send reset link'}
                    </button>

                    {successMessage && (
                        <div className="success-message">{successMessage}</div>
                    )}
                    {error && <div className="error-message">{error}</div>}

                    <div className="login-register-link">
                        Remembered your password?{' '}
                        <Link to="/login">Back to login</Link>
                    </div>
                </form>
            </div>
        </div>
    );
}

export default ForgotPassword;
