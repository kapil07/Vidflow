import path from "path";
import { AppError } from "../../shared/errors/AppError.js";
import { runFFprobe } from "../../shared/utils/ffprobe.js";
import { safeDeleteFile } from "../../shared/utils/fileSystem.js";
import { IVideoRepository } from "./video.interface.js";
import { CreateVideoData, StreamInfo, UpdateVideoData, UploadedFileData, Video } from "./video.types.js";
import { videoProcessingQueue } from "../../jobs/video-processing.queue.js";
import { VIDEO_PROCESSING_JOB } from "../../jobs/video-processing.types.js";
import fs from 'fs'
import { IUserRepository } from "../user/user.interface.js";

export class VideoService {
    constructor(private readonly videoRepo: IVideoRepository,
        private readonly userRepo: IUserRepository
    ) { }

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
        const video = await this.videoRepo.findById(videoId, userId);
        if(!video) {
            throw new AppError('Video not found', 404, 'VIDEO_NOT_FOUND')
        }

        const deleted = await this.videoRepo.softDelete(videoId, userId)

        if (!deleted) {
            throw new AppError("Video not found", 404, "VIDEO_NOT_FOUND")
        }

        // Decrement storage only if the file was actually uploaded
       // (fileSize is null for videos that never completed upload)
        if (video.fileSize) {
            await this.userRepo.decrementStorageUsed(userId, video.fileSize);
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
            originalFilename: file.originalname,
            mimeType: file.mimetype, 
            fileSize: BigInt(file.size),
            duration: probeResult.duration,
            metadata: probeResult
        })

        if (!updated) {
            // Race condition — another request already processed this video
            await safeDeleteFile(file.path);
            throw new AppError("Video is no longer in UPLOADING status", 409, "VIDEO_INVALID_STATUS")
        }

        // Step 6: Increment with raw file size — this is TEMPORARY
        // The worker will correct this to the processed file size after transcoding
        const withinQuota = await this.userRepo.incrementStorageUsed(userId, BigInt(file.size))

        if (!withinQuota) {
            // This should be rare — the pre-flight check should catch most cases.
            // But it can happen if two requests race past the pre-flight simultaneously.
            // The file is on disk and the DB record exists — we need to clean both up.

            await safeDeleteFile(file.path)
            await this.videoRepo.softDelete(videoId, userId)
            throw new AppError('Storage quota exceeded', 413, 'STORAGE_QUOTA_EXCEEDED');
        }   

        // Step 7: Enqueue the processing job — NEW in Phase 3
        // The worker will pick this up independently. We do not await
        // any processing here — just hand off the job and return.

        await videoProcessingQueue.add(VIDEO_PROCESSING_JOB, {
            videoId: updated.id
        });


        return updated
    }

    async streamVideo(videoId: string, _userId?: string): Promise<StreamInfo> {
        const video = await this.videoRepo.findByIdInternal(videoId);

        if (!video) {
            throw new AppError('Video not found', 404, 'VIDEO_NOT_FOUND');
        }

        if (video.status !== 'READY') {
            throw new AppError(`Video is not ready for streaming (status: ${video.status})`, 409, 'VIDEO_NOT_READY')
        }

        if (!video.storagePath) {
            throw new AppError('Video file not found', 404, 'VIDEO_FILE_NOT_FOUND')
        }

        const absolutePath = path.resolve(process.cwd(), video.storagePath);

        // Verify the file actually exists on disk before trying to stream it 
        try {
            await fs.promises.access(absolutePath, fs.constants.R_OK);
        } catch (error) {
            throw new AppError('Video file is not accessible', 404, 'VIDEO_FILE_NOT_FOUND')
        }

        const stat = await fs.promises.stat(absolutePath)

        return {
            filePath: absolutePath,
            fileSize: stat.size,
            contentType: 'video/mp4'
        }
    }

    async getThumbnailPath(videoId: string, _userId?: string): Promise<string> {
        const video = await this.videoRepo.findByIdInternal(videoId);

        if (!video) {
            throw new AppError('Video not found', 404, 'VIDEO_NOT_FOUND')
        }

        if (!video.thumbnailUrl) {
            throw new AppError('Thumbnail not available', 404, 'THUMBNAIL_NOT_FOUND');
        }

        const absolutePath = path.resolve(process.cwd(), video.thumbnailUrl)

        try {
            await fs.promises.access(absolutePath, fs.constants.R_OK);
        } catch (error) {
            throw new AppError('Thumbnail file is not accessible', 404, 'THUMBNAIL_NOT_FOUND');
        }
        return absolutePath
    }
}