import axios from "axios";
import type {
  AxiosInstance,
  AxiosError,
  InternalAxiosRequestConfig,
} from "axios";
import API_BASE_URL from "../config/api.config";

type RetriableConfig = InternalAxiosRequestConfig & { _retry?: boolean };

// Accept structured request bodies without forcing index signatures on every DTO.
type ApiClientData = object | FormData;

class ApiClient {
  private axiosInstance: AxiosInstance;

  // Dedicated client for refresh requests (no interceptors to avoid loops)
  private refreshInstance: AxiosInstance;

  // Single-flight refresh promise:
  // If many requests get 401 at the same time, only ONE refresh is sent.
  private refreshPromise: Promise<void> | null = null;

  constructor() {
    this.axiosInstance = axios.create({
      baseURL: API_BASE_URL,
      timeout: 100000,
      headers: { "Content-Type": "application/json" },
      withCredentials: false,
    });

    this.refreshInstance = axios.create({
      baseURL: API_BASE_URL,
      timeout: 100000,
      headers: { "Content-Type": "application/json" },
      withCredentials: false,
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

  private redirectToLogin() {
    // Keep it simple & reliable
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
