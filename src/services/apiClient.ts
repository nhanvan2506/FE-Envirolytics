import type {
    AxiosError,
    AxiosInstance,
    AxiosRequestConfig,
    AxiosResponse,
    InternalAxiosRequestConfig,
} from 'axios';
import axios from 'axios';
import API_BASE_URL from '../config/api.config';

type RequestOptions = AxiosRequestConfig & {
    suppressAuthRedirect?: boolean;
};

type RetriableConfig = InternalAxiosRequestConfig & {
    _retry?: boolean;
    suppressAuthRedirect?: boolean;
};

// Accept structured request bodies without forcing index signatures on every DTO.
type ApiClientData = object | FormData;

// Event listeners for logout
// This allows UserContext and other components to be notified when token expires
// so they can clear cached user data and redirect to login
type LogoutListener = () => void;

class ApiClient {
    private axiosInstance: AxiosInstance;

    // Dedicated client for refresh requests (no response interceptors to avoid loops)
    private refreshInstance: AxiosInstance;

    // Dedicated client for CSRF bootstrap requests (no interceptors to avoid loops)
    private csrfInstance: AxiosInstance;

    // Dedicated client for session validation (no response interceptors to avoid loops)
    private sessionCheckInstance: AxiosInstance;

    // Single-flight refresh promise:
    // If many requests get 401 at the same time, only ONE refresh is sent.
    private refreshPromise: Promise<void> | null = null;

    // Single-flight CSRF bootstrap promise:
    // If many unsafe requests start without a CSRF cookie, only ONE bootstrap is sent.
    private csrfPromise: Promise<void> | null = null;

    // Event system for logout
    // When token expires (401 error), we notify all listeners so they can react
    // This decouples apiClient from UserContext - they communicate via events
    // Without this: UserContext would show cached user even after token expired
    private logoutListeners: Set<LogoutListener> = new Set();

    constructor() {
        this.axiosInstance = axios.create(this.buildAxiosConfig());
        this.refreshInstance = axios.create(this.buildAxiosConfig());
        this.csrfInstance = axios.create(this.buildAxiosConfig());
        this.sessionCheckInstance = axios.create(this.buildAxiosConfig());

        this.axiosInstance.interceptors.request.use((config) =>
            this.attachCsrfHeader(config)
        );
        this.refreshInstance.interceptors.request.use((config) =>
            this.attachCsrfHeader(config)
        );

        this.axiosInstance.interceptors.response.use(
            (res) => res,
            async (error: AxiosError) => {
                const original = error.config as RetriableConfig | undefined;
                const status = error.response?.status;

                if (!original || !status) return Promise.reject(error);

                // Prevent infinite loops - check URL first
                const url = original.url ?? '';
                const suppressAuthRedirect = Boolean(
                    original.suppressAuthRedirect
                );

                // Don't redirect for public auth endpoints that can return handled errors
                if (
                    (url.includes('/auth/login/') &&
                        !url.includes('/auth/refresh/')) ||
                    url.includes('/auth/users/activate/confirm/') ||
                    url.includes('/auth/users/activate/resend/') ||
                    url.includes('/auth/forgot-password/') ||
                    url.includes('/auth/reset-password/confirm/')
                ) {
                    return Promise.reject(error);
                }

                if (status !== 401) return Promise.reject(error);

                // Prevent infinite loops on refresh
                if (url.includes('/auth/refresh/')) {
                    if (!suppressAuthRedirect) {
                        await this.redirectToLoginIfSessionExpired();
                    }

                    return Promise.reject(error);
                }

                // Retry guard: only retry once
                if (original._retry) {
                    if (!suppressAuthRedirect) {
                        await this.redirectToLoginIfSessionExpired();
                    }

                    return Promise.reject(error);
                }
                original._retry = true;

                try {
                    await this.refreshOnce();
                    return this.axiosInstance(original);
                } catch (refreshErr) {
                    if (!suppressAuthRedirect) {
                        await this.redirectToLoginIfSessionExpired();
                    }

                    return Promise.reject(refreshErr);
                }
            }
        );
    }

    private buildAxiosConfig() {
        return {
            baseURL: API_BASE_URL,
            timeout: 10000,
            headers: { 'Content-Type': 'application/json' },
            withCredentials: true,
        };
    }

    private getCookie(name: string): string | null {
        const cookie = document.cookie
            .split(';')
            .map((value) => value.trim())
            .find((value) => value.startsWith(`${name}=`));
        return cookie
            ? decodeURIComponent(cookie.slice(name.length + 1))
            : null;
    }

    private isUnsafeMethod(method?: string): boolean {
        return !['get', 'head', 'options', 'trace'].includes(
            (method ?? 'get').toLowerCase()
        );
    }

    private async ensureCsrfCookie(): Promise<void> {
        if (this.getCookie('csrftoken')) return;

        if (!this.csrfPromise) {
            this.csrfPromise = this.csrfInstance
                .get('/auth/csrf/')
                .then(() => undefined)
                .finally(() => {
                    this.csrfPromise = null;
                });
        }

        return this.csrfPromise;
    }

    private async attachCsrfHeader(
        config: InternalAxiosRequestConfig
    ): Promise<InternalAxiosRequestConfig> {
        if (!this.isUnsafeMethod(config.method)) return config;

        await this.ensureCsrfCookie();
        const csrfToken = this.getCookie('csrftoken');
        if (csrfToken) {
            config.headers.set('X-CSRFToken', csrfToken);
        }
        return config;
    }

    private async isAuthSessionExpired(): Promise<boolean> {
        try {
            await this.sessionCheckInstance.get('/auth/users/me/profile/');
            return false;
        } catch (err) {
            if (!axios.isAxiosError(err)) return false;
            const status = err.response?.status;
            return status === 401 || status === 403;
        }
    }

    private async redirectToLoginIfSessionExpired(): Promise<void> {
        if (await this.isAuthSessionExpired()) {
            this.redirectToLogin();
        }
    }

    // Subscribe to logout events
    // Called by UserProvider to clear user state when token expires
    // Returns unsubscribe function for cleanup to prevent memory leaks
    // Usage: const unsub = apiClient.onLogout(() => { clearUser() })
    onLogout(listener: LogoutListener): () => void {
        this.logoutListeners.add(listener);
        // Return unsubscribe function for cleanup
        return () => {
            this.logoutListeners.delete(listener);
        };
    }

    // Trigger all logout listeners when token expires
    // Called by redirectToLogin() before redirecting to /login
    // This ensures UserContext and other subscribers are notified synchronously
    // Each listener wrapped in try-catch to prevent cascade failures
    private notifyLogout() {
        this.logoutListeners.forEach((listener) => {
            try {
                listener();
            } catch (err) {
                console.error('Error in logout listener:', err);
            }
        });
    }

    // Redirect to login when token expires or authentication cannot recover
    // Called when:
    // 1. Token refresh fails (401 on /auth/refresh/)
    // 2. Retry limit exceeded on 401
    // 3. Token refresh request fails while recovering from 401
    //
    // IMPORTANT: Notify listeners BEFORE redirecting so UserContext can
    // clear cached user data while the app is still responsive
    private redirectToLogin() {
        // Notify all listeners (UserContext, etc.) before redirecting
        this.notifyLogout();
        // Hard redirect to /login - simple and reliable
        window.location.href = '/login';
    }

    private async refreshOnce(): Promise<void> {
        if (!this.refreshPromise) {
            this.refreshPromise = this.refreshInstance
                .post('/auth/refresh/')
                .then(() => undefined)
                .finally(() => {
                    this.refreshPromise = null;
                });
        }
        return this.refreshPromise;
    }

    ensureCsrfReady(): Promise<void> {
        return this.ensureCsrfCookie();
    }

    get<T>(url: string, config?: RequestOptions): Promise<AxiosResponse<T>> {
        return this.axiosInstance.get<T>(url, config);
    }
    post<T>(
        url: string,
        data?: ApiClientData,
        config?: RequestOptions
    ): Promise<AxiosResponse<T>> {
        return this.axiosInstance.post<T>(url, data, config);
    }
    put<T>(
        url: string,
        data?: ApiClientData,
        config?: RequestOptions
    ): Promise<AxiosResponse<T>> {
        return this.axiosInstance.put<T>(url, data, config);
    }
    delete<T>(url: string, config?: RequestOptions): Promise<AxiosResponse<T>> {
        return this.axiosInstance.delete<T>(url, config);
    }
    patch<T>(
        url: string,
        data?: ApiClientData,
        config?: RequestOptions
    ): Promise<AxiosResponse<T>> {
        return this.axiosInstance.patch<T>(url, data, config);
    }
}

export default new ApiClient();
