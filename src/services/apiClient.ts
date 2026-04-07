import axios from "axios";
import type {
  AxiosInstance,
  AxiosError,
  InternalAxiosRequestConfig,
} from "axios";
import API_BASE_URL from "../config/api.config";

type RetriableConfig = InternalAxiosRequestConfig & { _retry?: boolean };

// Accept either Record or FormData for flexible data types
type ApiClientData = Record<string, unknown> | FormData;

// Event listeners for logout
// This allows UserContext and other components to be notified when token expires
// so they can clear cached user data and redirect to login
type LogoutListener = () => void;

class ApiClient {
  private axiosInstance: AxiosInstance;

  // Dedicated client for refresh requests (no interceptors to avoid loops)
  private refreshInstance: AxiosInstance;

  // Single-flight refresh promise:
  // If many requests get 401 at the same time, only ONE refresh is sent.
  private refreshPromise: Promise<void> | null = null;

  // Event system for logout
  // When token expires (401 error), we notify all listeners so they can react
  // This decouples apiClient from UserContext - they communicate via events
  // Without this: UserContext would show cached user even after token expired
  private logoutListeners: Set<LogoutListener> = new Set();

  constructor() {
    this.axiosInstance = axios.create({
      baseURL: API_BASE_URL,
      timeout: 10000,
      headers: { "Content-Type": "application/json" },
      withCredentials: true,
    });

    this.refreshInstance = axios.create({
      baseURL: API_BASE_URL,
      timeout: 10000,
      headers: { "Content-Type": "application/json" },
      withCredentials: true,
    });

    this.axiosInstance.interceptors.response.use(
      (res) => res,
      async (error: AxiosError) => {
        const original = error.config as RetriableConfig | undefined;
        const status = error.response?.status;

        if (!original || !status) return Promise.reject(error);

        // Prevent infinite loops - check URL first
        const url = original.url ?? "";

        // Don't redirect if it's the login endpoint itself failing
        if (url.includes("/auth/login/") && !url.includes("/auth/refresh/")) {
          return Promise.reject(error);
        }

        // Don't redirect on profile fetch - user might not be logged in yet
        if (url.includes("/auth/users/profile/")) {
          return Promise.reject(error);
        }

        // Treat 403 as "not allowed / not logged in" (your current stage: no permission system yet)
        if (status === 403) {
          this.redirectToLogin();
          return Promise.reject(error);
        }

        if (status !== 401) return Promise.reject(error);

        // Prevent infinite loops on refresh
        if (url.includes("/auth/refresh/")) {
          this.redirectToLogin();
          return Promise.reject(error);
        }

        // Retry guard: only retry once
        if (original._retry) {
          this.redirectToLogin();
          return Promise.reject(error);
        }
        original._retry = true;

        try {
          await this.refreshOnce();
          return this.axiosInstance(original);
        } catch (refreshErr) {
          this.redirectToLogin();
          return Promise.reject(refreshErr);
        }
      },
    );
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
        console.error("Error in logout listener:", err);
      }
    });
  }

  // Redirect to login when token expires or authentication fails
  // Called when:
  // 1. Token refresh fails (401 on /auth/refresh/)
  // 2. Login request itself fails
  // 3. Forbidden request (403 - could be expired token)
  // 4. Retry limit exceeded on 401
  //
  // IMPORTANT: Notify listeners BEFORE redirecting so UserContext can
  // clear cached user data while the app is still responsive
  private redirectToLogin() {
    // Notify all listeners (UserContext, etc.) before redirecting
    this.notifyLogout();
    // Hard redirect to /login - simple and reliable
    window.location.href = "/login";
  }

  private async refreshOnce(): Promise<void> {
    if (!this.refreshPromise) {
      this.refreshPromise = this.refreshInstance
        .post("/auth/refresh/")
        .then(() => undefined)
        .finally(() => {
          this.refreshPromise = null;
        });
    }
    return this.refreshPromise;
  }

  get<T>(url: string, config?: Record<string, unknown>) {
    return this.axiosInstance.get<T>(url, config);
  }
  post<T>(url: string, data?: ApiClientData, config?: Record<string, unknown>) {
    return this.axiosInstance.post<T>(url, data, config);
  }
  put<T>(url: string, data?: ApiClientData, config?: Record<string, unknown>) {
    return this.axiosInstance.put<T>(url, data, config);
  }
  delete<T>(url: string, config?: Record<string, unknown>) {
    return this.axiosInstance.delete<T>(url, config);
  }
  patch<T>(
    url: string,
    data?: ApiClientData,
    config?: Record<string, unknown>,
  ) {
    return this.axiosInstance.patch<T>(url, data, config);
  }
}

export default new ApiClient();
