import { CreateVideoData, UpdateAfterUploadData, UpdateVideoData, Video } from "./video.types.js";

export interface IVideoRepository {
    findAllByUser(userId: string, options: { page: number, limit: number, status?: string }): Promise<{ videos: Video[], total: number }>;
    findById(id: string, userId: string): Promise<Video | null>;
    create(data: CreateVideoData): Promise<Video>
    update(id: string, userId: string, data: UpdateVideoData): Promise<Video | null>
    softDelete(id: string, userId: string): Promise<boolean>
    updateAfterUpload(id: string, userId: string,data: UpdateAfterUploadData): Promise<Video | null>
    markProcessing(id: string): Promise<Video | null>
    markReady(id: string, data:{processedStoragePath: string; thumbnailUrl: string}): Promise<Video | null>
    markError(id: string, errorMessage: string): Promise<Video | null>
    findByIdInternal(id: string): Promise<Video | null>
}