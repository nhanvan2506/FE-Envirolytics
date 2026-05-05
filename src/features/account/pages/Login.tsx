import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import full_logo from '../../../assets/full_logo-optimized.png';
import ThemeToggle from '../../../components/ThemeToggle';
import { useUser } from '../../../context/UserContext';
import { getDefaultRouteForRole, normalizeUserRole } from '../../../lib/rbac';
import apiClient from '../../../services/apiClient';
import {
    getErrorStatus,
    getFirstFieldError,
    parseBackendValidation,
    type FieldErrors,
} from '../../../utils/authValidation';
import './Login.css';

function Login() {
    const navigate = useNavigate();
    const location = useLocation();
    const { clearUser, setAuthenticatedUser } = useUser();
    const loginState = (location.state as { message?: string } | null) ?? null;
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState(loginState?.message?.trim() ?? '');
    const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
    const [loading, setLoading] = useState(false);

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

    const handleLogin = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        setError('');
        setFieldErrors({});
        setLoading(true);

        try {
            await apiClient.ensureCsrfReady();
            const response = await apiClient.post<Record<string, unknown>>(
                '/auth/login/',
                {
                    username: username.trim(),
                    password,
                }
            );

            const loginRole = normalizeUserRole(
                (response.data.role as string | undefined) ?? null
            );

            if (!loginRole) {
                clearUser();
                setError(
                    'Login succeeded, but your account could not be loaded. Please try again.'
                );
                setLoading(false);
                return;
            }

            const authenticatedUser = await setAuthenticatedUser({
                id:
                    (response.data.user_id as string | undefined) ??
                    (response.data.id as string | undefined) ??
                    undefined,
                username: username.trim(),
                role: loginRole,
            });
            const profileRole = normalizeUserRole(authenticatedUser?.role);

            if (!profileRole) {
                clearUser();
                setError(
                    'Login succeeded, but your account profile could not be loaded. Please try again.'
                );
                setLoading(false);
                return;
            }

            const defaultRoute = getDefaultRouteForRole(profileRole);

            if (!defaultRoute) {
                clearUser();
                setError('Unable to continue after login. Please try again.');
                setLoading(false);
                return;
            }

            navigate(defaultRoute, { replace: true });
        } catch (loginError) {
            const errorStatus = getErrorStatus(loginError);

            if (errorStatus === 401) {
                setFieldErrors({});
                setError('Incorrect username or password.');
                setLoading(false);
                return;
            }

            if (errorStatus === 403) {
                const parsedError = parseBackendValidation(
                    loginError,
                    'Email activation is required before login.'
                );
                const activationEmail =
                    parsedError.fieldErrors.email?.[0] ?? username.trim();

                setFieldErrors({});
                setLoading(false);
                navigate('/activate-account', {
                    state: {
                        email: activationEmail,
                        message:
                            parsedError.generalErrors[0] ??
                            'Email activation is required before login.',
                    },
                });
                return;
            }

            const parsedError = parseBackendValidation(
                loginError,
                'Login failed. Please try again.'
            );

            setFieldErrors(parsedError.fieldErrors);
            setError(
                parsedError.generalErrors.length > 0
                    ? parsedError.generalErrors.join('\n')
                    : parsedError.message
            );
            setLoading(false);
        }
    };

    const usernameError = getFirstFieldError(fieldErrors, 'username');
    const passwordError = getFirstFieldError(fieldErrors, 'password');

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
                <div className="login-subtitle">
                    Data-Driven Environmental Insights
                </div>

                <form className="login-form" onSubmit={handleLogin} noValidate>
                    <label
                        className="login-label-username"
                        htmlFor="login-username"
                    >
                        Username
                    </label>
                    <input
                        id="login-username"
                        className="text-field-input"
                        type="text"
                        placeholder="Enter your username"
                        value={username}
                        onChange={(e) => {
                            setUsername(e.target.value);
                            clearFieldError('username');
                            setError('');
                        }}
                        aria-invalid={Boolean(usernameError)}
                        required
                    />
                    {usernameError && (
                        <div className="field-meta">
                            <div className="field-error-text">
                                {usernameError}
                            </div>
                        </div>
                    )}

                    <label
                        className="login-label-password"
                        htmlFor="login-password"
                    >
                        Password
                    </label>
                    <input
                        id="login-password"
                        className="password-field-input"
                        type="password"
                        placeholder="Enter your password"
                        value={password}
                        onChange={(e) => {
                            setPassword(e.target.value);
                            clearFieldError('password');
                            setError('');
                        }}
                        aria-invalid={Boolean(passwordError)}
                        required
                    />
                    {passwordError && (
                        <div className="field-meta">
                            <div className="field-error-text">
                                {passwordError}
                            </div>
                        </div>
                    )}

                    <Link
                        className="login-forgot-password"
                        to="/forgot-password"
                    >
                        Forgot Password?
                    </Link>

                    {error && <div className="error-message">{error}</div>}

                    <button
                        className="btn-primary"
                        type="submit"
                        disabled={loading}
                    >
                        {loading ? 'Logging in...' : 'Login'}
                    </button>

                    <div className="login-register-link">
                        Not a member? <Link to="/register">Register now</Link>
                    </div>
                </form>
            </div>
        </div>
    );
}

export default Login;
