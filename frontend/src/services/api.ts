import axios, { AxiosError, InternalAxiosRequestConfig } from "axios";
import type {
  AdminAnalytics,
  AdminUserItem,
  BatchClassificationResponse,
  ClassificationRecord,
  DashboardAnalytics,
  DisposalRecommendation,
  ModelInfo,
  PaginatedResponse,
  PublicImpactData,
  User,
  WasteCategory,
} from "../types";

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || "/api/v1";

export const TOKEN_STORAGE_KEY = "ecosort_access_token";
export const REFRESH_STORAGE_KEY = "ecosort_refresh_token";

export const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

api.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  const token = localStorage.getItem(TOKEN_STORAGE_KEY);
  if (token && config.headers) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

let isRefreshing = false;
let pendingQueue: Array<{
  resolve: (token: string | null) => void;
  reject: (err: unknown) => void;
}> = [];

const flushQueue = (error: unknown, token: string | null) => {
  pendingQueue.forEach((p) => {
    if (error) p.reject(error);
    else p.resolve(token);
  });
  pendingQueue = [];
};

api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as InternalAxiosRequestConfig & { _retry?: boolean };
    if (
      error.response?.status === 401 &&
      originalRequest &&
      !originalRequest._retry &&
      !originalRequest.url?.includes("/auth/login/") &&
      !originalRequest.url?.includes("/auth/refresh/")
    ) {
      const refreshToken = localStorage.getItem(REFRESH_STORAGE_KEY);
      if (!refreshToken) {
        localStorage.removeItem(TOKEN_STORAGE_KEY);
        return Promise.reject(error);
      }

      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          pendingQueue.push({ resolve, reject });
        }).then((newToken) => {
          if (newToken && originalRequest.headers) {
            originalRequest.headers.Authorization = `Bearer ${newToken}`;
          }
          return api(originalRequest);
        });
      }

      originalRequest._retry = true;
      isRefreshing = true;

      try {
        const res = await axios.post<{ access: string; refresh?: string }>(
          `${API_BASE_URL}/auth/refresh/`,
          { refresh: refreshToken }
        );
        const newAccess = res.data.access;
        localStorage.setItem(TOKEN_STORAGE_KEY, newAccess);
        if (res.data.refresh) {
          localStorage.setItem(REFRESH_STORAGE_KEY, res.data.refresh);
        }
        flushQueue(null, newAccess);
        if (originalRequest.headers) {
          originalRequest.headers.Authorization = `Bearer ${newAccess}`;
        }
        return api(originalRequest);
      } catch (refreshErr) {
        flushQueue(refreshErr, null);
        localStorage.removeItem(TOKEN_STORAGE_KEY);
        localStorage.removeItem(REFRESH_STORAGE_KEY);
        return Promise.reject(refreshErr);
      } finally {
        isRefreshing = false;
      }
    }
    return Promise.reject(error);
  }
);

export function extractApiError(err: unknown, fallback = "Something went wrong. Please try again."): string {
  if (axios.isAxiosError(err)) {
    const data = err.response?.data as Record<string, unknown> | undefined;
    if (!data) return fallback;
    if (typeof data.detail === "string") return data.detail;
    const firstKey = Object.keys(data)[0];
    if (firstKey) {
      const val = data[firstKey];
      if (Array.isArray(val) && typeof val[0] === "string") return `${firstKey}: ${val[0]}`;
      if (typeof val === "string") return val;
    }
  }
  return fallback;
}

export const authApi = {
  register: (payload: {
    username: string;
    email: string;
    first_name: string;
    last_name: string;
    password: string;
    password_confirm: string;
    organization?: string;
    location?: string;
  }) => api.post<{ user: User; access: string; refresh: string }>("/auth/register/", payload),

  login: (payload: { username: string; password: string }) =>
    api.post<{ user: User; access: string; refresh: string }>("/auth/login/", payload),

  logout: (refresh: string) => api.post("/auth/logout/", { refresh }),

  getProfile: () => api.get<User>("/auth/profile/"),

  updateProfile: (payload: {
    first_name?: string;
    last_name?: string;
    email?: string;
    organization?: string;
    location?: string;
    bio?: string;
  }) => api.patch<User>("/auth/profile/", payload),

  changePassword: (payload: {
    current_password: string;
    new_password: string;
    new_password_confirm: string;
  }) => api.post("/auth/change-password/", payload),
};

export const categoriesApi = {
  list: () => api.get<WasteCategory[]>("/categories/"),
  recommendations: () => api.get<DisposalRecommendation[]>("/recommendations/"),
};

export const classifyApi = {
  classifyImage: (file: File | Blob, filename: string, captureSource: "upload" | "camera") => {
    const formData = new FormData();
    formData.append("image", file, filename);
    formData.append("capture_source", captureSource);
    return api.post<ClassificationRecord>("/classify/", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
  },
  classifyBatch: (files: File[]) => {
    const formData = new FormData();
    files.forEach((f) => formData.append("images", f, f.name));
    return api.post<BatchClassificationResponse>("/classify/batch/", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
  },
};

export const historyApi = {
  list: (params?: {
    page?: number;
    search?: string;
    category?: string;
    date_range?: string;
    capture_source?: string;
  }) => api.get<PaginatedResponse<ClassificationRecord>>("/history/", { params }),

  get: (id: number) => api.get<ClassificationRecord>(`/history/${id}/`),

  submitFeedback: (
    id: number,
    payload: {
      feedback_status: "unreviewed" | "accurate" | "incorrect";
      user_corrected_label?: string;
      notes?: string;
    }
  ) => api.patch<ClassificationRecord>(`/history/${id}/feedback/`, payload),

  remove: (id: number) => api.delete(`/history/${id}/`),
};

export const analyticsApi = {
  publicImpact: () => api.get<PublicImpactData>("/impact/"),
  modelInfo: () => api.get<ModelInfo>("/model-info/"),
  userDashboard: (dateRange: string) =>
    api.get<DashboardAnalytics>("/dashboard/analytics/", { params: { date_range: dateRange } }),
};

export const reportsApi = {
  downloadUserCsv: (params?: { date_range?: string; category?: string }) =>
    api.get("/reports/export/csv/", { params, responseType: "blob" }),
  downloadUserJson: (params?: { date_range?: string; category?: string }) =>
    api.get("/reports/export/json/", { params, responseType: "blob" }),
  downloadUserArchive: () =>
    api.get("/reports/export/archive/", { responseType: "blob" }),
  downloadAdminCsv: (params?: { date_range?: string; category?: string }) =>
    api.get("/reports/admin/export/csv/", { params, responseType: "blob" }),
  downloadAdminErrorsCsv: () =>
    api.get("/reports/admin/errors/csv/", { responseType: "blob" }),
  downloadAdminAuditCsv: () =>
    api.get("/reports/admin/audit/csv/", { responseType: "blob" }),
};

export const adminApi = {
  analytics: (dateRange: string) =>
    api.get<AdminAnalytics>("/admin/analytics/", { params: { date_range: dateRange } }),
  users: (params?: { page?: number; search?: string }) =>
    api.get<PaginatedResponse<AdminUserItem>>("/auth/admin/users/", { params }),
  updateUser: (id: number, payload: { is_active?: boolean; role?: "user" | "admin" }) =>
    api.patch<AdminUserItem>(`/auth/admin/users/${id}/`, payload),
  deleteUser: (id: number) => api.delete(`/auth/admin/users/${id}/`),
  classifications: (params?: {
    page?: number;
    search?: string;
    category?: string;
    date_range?: string;
    feedback_status?: string;
  }) =>
    api.get<PaginatedResponse<ClassificationRecord>>("/admin/classifications/", { params }),
  updateRecommendation: (
    id: number,
    payload: Partial<
      Pick<
        DisposalRecommendation,
        "summary" | "instructions" | "recycling_info" | "safety_precautions" | "environmental_benefits" | "composting_guide"
      >
    >
  ) => api.patch<DisposalRecommendation>(`/recommendations/admin/${id}/`, payload),
};
