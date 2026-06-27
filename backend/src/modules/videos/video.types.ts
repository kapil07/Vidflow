export type VideoStatus =
    | "UPLOADING"
    | "QUEUED"
    | "PROCESSING"
    | "READY"
    | "ERROR";

export interface Video {
    id: string;
    userId: string;

    title: string;
    description: string | null;

    originalFilename: string;
    fileSize: bigint;
    mimeType: string;

    duration: number | null;

    status: VideoStatus;

    storagePath: string | null;
    thumbnailUrl: string | null;

    metadata: Record<string, unknown> | null;
    errorMessage: string | null;

    viewsCount: number;

    createdAt: Date;
    updatedAt: Date;
    deletedAt: Date | null;
}

export interface CreateVideoData {
    userId: string;
    title: string;
    description?: string;
    originalFilename: string;
    fileSize: bigint;
    mimeType: string;
}

export interface UpdateVideoData {
    title?: string;
    description?: string;
}