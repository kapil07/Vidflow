import { Job, Worker } from "bullmq";
import { VIDEO_PROCESSING_QUEUE, VideoProcessingJobData } from "./video-processing.types.js";
import { logger } from "../config/logger.js";
import { videoRepository } from "../modules/videos/video.container.js";
import path from "path";
import { v4 as uuidv4 } from 'uuid';
import { config } from "../config/index.js";
import { generateThumbnail, transcodeVideo } from "../shared/utils/ffmpeg.js";
import { safeDeleteFile } from "../shared/utils/fileSystem.js";
import { redisConnection } from "../config/redis.js";
import fs from 'fs';
import { userRepository } from "../modules/user/user.container.js";

async function processVideoJob(job: Job<VideoProcessingJobData>): Promise<void> {
    const { videoId } = job.data
    logger.info(`Processing video ${videoId} (job ${job.id})`);

    // Step 1: Fetch the video — we need its storage_path (the raw uploaded file)
    const video = await videoRepository.findByIdInternal(videoId);

    if (!video) {
        logger.error(`Video ${videoId} not found - skipping job`);
        return
    }

    if (!video.storagePath) {
        logger.error(`Video ${videoId} has no storage_path — cannot process`);
        await videoRepository.markError(videoId, 'No uploaded file found for this video');
        return;
    }

    const rawFilePath = path.resolve(process.cwd(), video.storagePath);
    const processedFileName = `${uuidv4()}.mp4`;
    const thumbnailFilename = `${uuidv4()}.jpg`;

    const processedPath = path.join(config.UPLOAD_DIR, 'processed', processedFileName);
    const thumbnailPath = path.join(config.UPLOAD_DIR, 'processed', thumbnailFilename);

    try {
        // Step 2: Mark as PROCESSING
        const marked = await videoRepository.markProcessing(videoId);
        if (!marked) {
            // Video was not in QUEUED status — another worker may have grabbed it,
            // or it was deleted. Do not proceed.
            logger.warn(`Video ${videoId} not in QUEUED status — skipping`);
            return;
        }

        await job.updateProgress(10);

        // Step 3: Transcode
        await transcodeVideo({
            inputPath: rawFilePath,
            outputPath: processedPath
        });

        const processedStat = await fs.promises.stat(processedPath);
        const processedFileSize = BigInt(processedStat.size);

        await job.updateProgress(70);

        // Step 4: Generate thumbnail (from the newly transcoded file —
        // guarantees the thumbnail matches what will actually be served)

        await generateThumbnail(processedPath, thumbnailPath);
        await job.updateProgress(90);

        // Step 5: Mark READY
        const relativeProcessedPath = path.relative(process.cwd(), processedPath);
        const relativeThumbnailPath = path.relative(process.cwd(), thumbnailPath);

        await videoRepository.markReady(videoId, {
            processedStoragePath: relativeProcessedPath,
            thumbnailUrl: relativeThumbnailPath,
            fileSize: processedFileSize,
        });

        // We charged raw size at upload time — now swap it for the real processed size
        if (video.fileSize) {
            await userRepository.decrementStorageUsed(video.userId, video.fileSize);
        }
        await userRepository.incrementStorageUsed(video.userId, processedFileSize);

        // NEW — delete the raw file, it is no longer needed
        await safeDeleteFile(rawFilePath);
        logger.info(`Deleted raw file after successful transcode: ${rawFilePath}`);

        await job.updateProgress(100);

        logger.info(`Video ${videoId} processed successfully`);

    } catch (error: any) {
        // Clean up any partial output files from a failed transcode
        await safeDeleteFile(processedPath);
        await safeDeleteFile(thumbnailPath);

        logger.error(`Failed to process video ${videoId}: ${error.message}`);

        // Only mark ERROR on the final attempt — let BullMQ retry first.
        // job.attemptsMade is 1-indexed; opts.attempts is the configured max.
        const isLastAttempt = job.attemptsMade >= (job.opts.attempts ?? 1);
        if (isLastAttempt) {
            await videoRepository.markError(
                videoId,
                error.message ?? 'Video processing failed'
            );
        }

        throw error; // rethrow so BullMQ records the failure and retries
    }
}

export const videoProcessingWorker = new Worker<VideoProcessingJobData>(
    VIDEO_PROCESSING_QUEUE,
    processVideoJob,
    {
        connection: redisConnection,
        concurrency: config.FFMPEG_CONCURRENCY,
    }
)

videoProcessingWorker.on('completed', (job) => {
    logger.info(`Job ${job.id} completed`);
});

videoProcessingWorker.on('failed', (job, err) => {
    logger.error(`Job ${job?.id} failed after retries: ${err.message}`);
});
