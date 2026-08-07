import axios from 'axios';
import type { AuthResponse, ApiResponse, Video, VideoListResponse, VideoStatusResponse, StorageInfo } from '../types';

const API_BASE_URL = '/api/v1';

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add request interceptor to attach JWT token
apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem('vidflow_access_token');
  if (token && config.headers) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
}, (error) => Promise.reject(error));

// Add response interceptor for token refresh
apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;
      const refreshToken = localStorage.getItem('vidflow_refresh_token');
      if (refreshToken) {
        try {
          const res = await axios.post<AuthResponse>(`${API_BASE_URL}/auth/refresh`, {
            refreshToken,
          });
          if (res.data?.data?.tokens) {
            const { accessToken, refreshToken: newRefreshToken } = res.data.data.tokens;
            localStorage.setItem('vidflow_access_token', accessToken);
            localStorage.setItem('vidflow_refresh_token', newRefreshToken);
            originalRequest.headers.Authorization = `Bearer ${accessToken}`;
            return apiClient(originalRequest);
          }
        } catch (refreshErr) {
          localStorage.removeItem('vidflow_access_token');
          localStorage.removeItem('vidflow_refresh_token');
          localStorage.removeItem('vidflow_user');
          window.dispatchEvent(new Event('vidflow_auth_expired'));
        }
      }
    }
    return Promise.reject(error);
  }
);

// Auth Endpoints
export const authApi = {
  register: async (data: { email: string; password: string; displayName: string }) => {
    const res = await apiClient.post<AuthResponse>('/auth/register', data);
    return res.data;
  },
  login: async (data: { email: string; password: string }) => {
    const res = await apiClient.post<AuthResponse>('/auth/login', data);
    return res.data;
  },
  logout: async () => {
    const refreshToken = localStorage.getItem('vidflow_refresh_token');
    if (refreshToken) {
      await apiClient.post('/auth/logout', { refreshToken }).catch(() => {});
    }
    localStorage.removeItem('vidflow_access_token');
    localStorage.removeItem('vidflow_refresh_token');
    localStorage.removeItem('vidflow_user');
  },
  getMe: async () => {
    const res = await apiClient.get<ApiResponse<any>>('/auth/me');
    return res.data;
  },
};

// Video Endpoints
export const videoApi = {
  create: async (title: string, description?: string) => {
    const res = await apiClient.post<ApiResponse<Video>>('/videos', { title, description });
    return res.data;
  },
  upload: async (videoId: string, file: File, onUploadProgress?: (progressEvent: any) => void) => {
    const formData = new FormData();
    formData.append('video', file);

    const res = await apiClient.post<ApiResponse<Video>>(`/videos/${videoId}/upload`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
      onUploadProgress,
    });
    return res.data;
  },
  list: async (params?: { page?: number; limit?: number; status?: string }) => {
    const res = await apiClient.get<ApiResponse<VideoListResponse>>('/videos', { params });
    return res.data;
  },
  getById: async (id: string) => {
    const res = await apiClient.get<ApiResponse<Video>>(`/videos/${id}`);
    return res.data;
  },
  update: async (id: string, data: { title?: string; description?: string }) => {
    const res = await apiClient.patch<ApiResponse<Video>>(`/videos/${id}`, data);
    return res.data;
  },
  delete: async (id: string) => {
    const res = await apiClient.delete<ApiResponse<null>>(`/videos/${id}`);
    return res.data;
  },
  getStatus: async (id: string) => {
    const res = await apiClient.get<ApiResponse<VideoStatusResponse>>(`/videos/${id}/status`);
    return res.data;
  },
  getStreamUrl: (id: string) => {
    const token = localStorage.getItem('vidflow_access_token');
    return `/api/v1/videos/${id}/stream${token ? `?token=${encodeURIComponent(token)}` : ''}`;
  },
  getThumbnailUrl: (id: string) => {
    const token = localStorage.getItem('vidflow_access_token');
    return `/api/v1/videos/${id}/thumbnail${token ? `?token=${encodeURIComponent(token)}` : ''}`;
  },
};

// User Endpoints
export const userApi = {
  getStorageInfo: async () => {
    const res = await apiClient.get<ApiResponse<StorageInfo>>('/users/me/storage');
    return res.data;
  },
};
