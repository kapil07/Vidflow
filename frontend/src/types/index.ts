export type VideoStatus = "UPLOADING" | "QUEUED" | "PROCESSING" | "READY" | "ERROR";

export interface User {
  id: string;
  email: string;
  displayName: string;
  avatarUrl: string | null;
  storageUsed: string | number;
  storageLimit: string | number;
  isVerified: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Video {
  id: string;
  userId: string;
  title: string;
  description: string | null;
  originalFilename: string;
  fileSize: string | number;
  mimeType: string;
  duration: number | null;
  status: VideoStatus;
  storagePath: string | null;
  thumbnailUrl: string | null;
  metadata: {
    duration?: number;
    width?: number;
    height?: number;
    codec?: string;
    audioCodec?: string;
    bitrate?: number;
    frameRate?: string;
  } | null;
  errorMessage: string | null;
  viewsCount: number;
  createdAt: string;
  updatedAt: string;
  deletedAt?: string | null;
}

export interface AuthResponse {
  success: boolean;
  message: string;
  data: {
    user: User;
    tokens: {
      accessToken: string;
      refreshToken: string;
    };
  };
}

export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
}

export interface VideoListResponse {
  videos: Video[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface VideoStatusResponse {
  id: string;
  status: VideoStatus;
  duration: number | null;
  thumbnailUrl: string | null;
  errorMessage: string | null;
  metadata: Record<string, any> | null;
  updatedAt: string;
}

export interface StorageInfo {
  storageUsed: number;
  storageLimit: number;
  storageUsedMB: number;
  storageLimitMB: number;
  percentageUsed: number;
  remainingBytes: number;
}
