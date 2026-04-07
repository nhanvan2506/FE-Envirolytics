import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import full_logo from '../../../assets/full_logo.png';
import { useUser } from '../../../context/UserContext';
import { getDefaultRouteForRole, normalizeUserRole } from '../../../lib/rbac';
import apiClient from '../../../services/apiClient';
import './Login.css';

function Login() {
    const navigate = useNavigate();
    const { clearUser, fetchUser, setAuthenticatedUser } = useUser();
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    const handleLogin = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        setError('');
        setLoading(true);

        try {
            const response = await apiClient.post<Record<string, unknown>>(
                '/auth/login/',
                {
                    username,
                    password,
                }
            );

            const loginRole = normalizeUserRole(
                (response.data.role as string | undefined) ?? null
            );

            if (!loginRole) {
                clearUser();
                setError('Server login response did not include a valid role.');
                setLoading(false);
                return;
            }

            setAuthenticatedUser({
                id: (response.data.id as string | undefined) ?? undefined,
                username:
                    (response.data.username as string | undefined) ?? username,
                first_name:
                    (response.data.first_name as string | undefined) ?? '',
                last_name:
                    (response.data.last_name as string | undefined) ?? '',
                role: loginRole,
                avatar_url:
                    (response.data.avatar_url as string | null | undefined) ??
                    null,
            });

            // Fetch user profile after successful login to populate context
            const fetchedUser = await fetchUser();
            const resolvedRole = fetchedUser?.role ?? loginRole;
            const defaultRoute = getDefaultRouteForRole(resolvedRole);

            if (!defaultRoute) {
                clearUser();
                setError(
                    'Unable to resolve a default route for the authenticated role.'
                );
                setLoading(false);
                return;
            }

            // Navigate to role-based default page
            navigate(defaultRoute, { replace: true });
        } catch (error) {
            // Extract error message from backend response
            let errorMessage = 'Login failed. Please try again.';

            const errorObj = error as Record<string, unknown>;
            if (errorObj.response && typeof errorObj.response === 'object') {
                const data = errorObj.response as Record<string, unknown>;
                // Handle different error response formats
                if (data.detail && typeof data.detail === 'string') {
                    errorMessage = data.detail;
                } else if (data.message && typeof data.message === 'string') {
                    errorMessage = data.message;
                } else if (data.non_field_errors) {
                    errorMessage = Array.isArray(data.non_field_errors)
                        ? (data.non_field_errors as string[]).join(', ')
                        : String(data.non_field_errors);
                } else if (typeof data === 'string') {
                    errorMessage = data;
                }
            } else if (
                errorObj.message &&
                typeof errorObj.message === 'string'
            ) {
                errorMessage = errorObj.message;
            }

            setError(errorMessage);
            setLoading(false);
        }
    };

    return (
        <div className="login">
            <div className="login-left">
                <Link to="/dashboard/local-government">
                    <div className="login-image">
                        <img src={full_logo} alt="Envirolytics" />
                    </div>
                </Link>
            </div>

            <div className="login-right">
                <div className="login-subtitle">
                    Data-Driven Environmental Insights
                </div>

                <form className="login-form" onSubmit={handleLogin}>
                    <label className="login-label-username">Username</label>
                    <input
                        className="text-field-input"
                        type="text"
                        placeholder="Enter your username"
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                        required
                    />

                    <label className="login-label-password">Password</label>
                    <input
                        className="password-field-input"
                        type="password"
                        placeholder="Enter your password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        required
                    />

                    <div className="login-forgot-password">
                        Forgot Password?
                    </div>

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
