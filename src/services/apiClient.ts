import axios from "axios";
import type { AxiosInstance, AxiosError, InternalAxiosRequestConfig } from "axios";
import API_BASE_URL from "../config/api.config";

type RetriableConfig = InternalAxiosRequestConfig & { _retry?: boolean };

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

        // Treat 403 as "not allowed / not logged in" (your current stage: no permission system yet)
        if (status === 403) {
          this.redirectToLogin();
          return Promise.reject(error);
        }

        if (status !== 401) return Promise.reject(error);

        // Prevent infinite loops
        const url = original.url ?? "";
        if (url.includes("/auth/token/refresh/")) {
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
      }
    );
  }

  private redirectToLogin() {
    // Keep it simple & reliable
    window.location.href = "/login";
  }

  private async refreshOnce(): Promise<void> {
    if (!this.refreshPromise) {
      this.refreshPromise = this.refreshInstance
        .post("/auth/token/refresh/")
        .then(() => undefined)
        .finally(() => {
          this.refreshPromise = null;
        });
    }
    return this.refreshPromise;
  }

  get<T>(url: string, config?: any) {
    return this.axiosInstance.get<T>(url, config);
  }
  post<T>(url: string, data?: any, config?: any) {
    return this.axiosInstance.post<T>(url, data, config);
  }
  put<T>(url: string, data?: any, config?: any) {
    return this.axiosInstance.put<T>(url, data, config);
  }
  delete<T>(url: string, config?: any) {
    return this.axiosInstance.delete<T>(url, config);
  }
  patch<T>(url: string, data?: any, config?: any) {
    return this.axiosInstance.patch<T>(url, data, config);
  }
}

export default new ApiClient();
