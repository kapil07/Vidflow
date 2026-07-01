import path from "path";
import { AppError } from "../../shared/errors/AppError.js";
import { runFFprobe } from "../../shared/utils/ffprobe.js";
import { safeDeleteFile } from "../../shared/utils/fileSystem.js";
import { IVideoRepository } from "./video.interface.js";
import { CreateVideoData, UpdateVideoData, UploadedFileData, Video } from "./video.types.js";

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

    async processUpload(
        videoId: string,
        userId: string,
        file: UploadedFileData
    ): Promise<Video> {
        // Step 1: Verify video exists and belongs to this user
        const video = await this.videoRepo.findById(videoId, userId);

        if (!video) {
            // File is on the disk delete it
            await safeDeleteFile(file.path);
            throw new AppError("Video not found", 404, "VIDEO_NOT_FOUND")
        }

        // Step 2: Verify video is in UPLOADING status
        if (video.status !== 'UPLOADING') {
            await safeDeleteFile(file.path);
            throw new AppError(`Video is in ${video.status} status and cannot accept a new Upload`, 409, "VIDEO_NOT_IN_UPLOADING_STATUS")
        }

        // Step 3: Run FFprobe
        let probeResult;
        try {
            probeResult = await runFFprobe(file.path)
        } catch (error) {
            await safeDeleteFile(file.path);
            throw new AppError('Failed to process video file. Ensure it is a valid video', 422, 'INVALID_VIDEO_FILE')
        }

        // Step 4: Build the relative storage path (store relative, not absolute)
        // Absolute paths break when you move the server or mount a different volume

        const storagePath = path.relative(process.cwd(), file.path);

        // Step: 5 Update the DB atomically
        const updated = await this.videoRepo.updateAfterUpload(videoId, userId, {
            storagePath,
            fileSize: BigInt(file.size),
            duration: probeResult.duration,
            metadata: probeResult
        })

        if (!updated) {
            // Race condition — another request already processed this video
            await safeDeleteFile(file.path);
            throw new AppError("Video is no longer in UPLOADING status", 409, "VIDEO_INVALID_STATUS")
        }
        return updated
    }
}