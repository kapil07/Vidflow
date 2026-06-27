import { AppError } from "../../shared/errors/AppError.js";
import { IVideoRepository } from "./video.interface.js";
import { CreateVideoData, UpdateVideoData, Video } from "./video.types.js";

export class VideoService {
    constructor(private readonly videoRepo: IVideoRepository) { }

    async createVideo(userId: string, data: Omit<CreateVideoData, "userId">): Promise<Video> {
        return this.videoRepo.create({
            userId,
            ...data
        })
    }

    async getVideo(videoId: string, userId: string): Promise<Video | null> {
        const video = await this.videoRepo.findById(videoId, userId);

        if (!video) {
            throw new AppError("Video Not found ", 404, "VIDE_NOT_FOUND")
        }

        return video
    }

    async listVideos(userId: string, options: {
        page: number,
        limit: number,
        status?: string
    }): Promise<{ videos: Video[], total: number, page: number, limit: number, totalPages: number }> {
        const result = await this.videoRepo.findAllByUser(userId, options);

        return {
            videos: result.videos,
            total: result.total,
            page: options.page,
            limit: options.limit,
            totalPages: Math.ceil(result.total / options.limit)
        }
    }

    async updateVideo(videoId: string, userId: string, data: UpdateVideoData): Promise<Video> {
        const video = await this.videoRepo.update(videoId, userId, data)

        if (!video) {
            throw new AppError("Video not found", 404, "VIDEO_NOT_FOUND")
        }

        return video
    }

    async deleteVideo(videoId: string, userId: string): Promise<void> {
        const deleted = await this.videoRepo.softDelete(videoId, userId)

        if (!deleted) {
            throw new AppError("Video not found", 404, "VIDEO_NOT_FOUND")
        }
    }

    async getVideoStatus(videoId: string, userId: string): Promise<{ status: string, errorMessage: string | null }> {
        const video = await this.videoRepo.findById(videoId, userId)
        if (!video) {
            throw new AppError("Video not found", 404, "VIDEO_NOT_FOUND")
        }

        return {
            status: video.status,
            errorMessage: video.errorMessage ?? null
        }
    }


}