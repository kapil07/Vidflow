import { CreateVideoData, UpdateAfterUploadData, UpdateVideoData, Video } from "./video.types.js";

export interface IVideoRepository {
    findAllByUser(userId: string, options: { page: number, limit: number, status?: string }): Promise<{ videos: Video[], total: number }>;
    findById(id: string, userId: string): Promise<Video | null>;
    create(data: CreateVideoData): Promise<Video>
    update(id: string, userId: string, data: UpdateVideoData): Promise<Video | null>
    softDelete(id: string, userId: string): Promise<boolean>
    updateAfterUpload(id: string, userId: string,data: UpdateAfterUploadData): Promise<Video | null>
}