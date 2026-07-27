import { Queue } from "bullmq";
import { VIDEO_PROCESSING_QUEUE, VideoProcessingJobData } from "./video-processing.types.js";
import { redisConnection } from "../config/redis.js";

export const videoProcessingQueue = new Queue<VideoProcessingJobData>(
    VIDEO_PROCESSING_QUEUE,
    {
        connection: redisConnection,
        defaultJobOptions: {
            attempts: 3,       // retry up to 3 times on failure
            backoff: {
                type: "exponential",  // 5s, then 10s, then 20s between retries
                delay: 5000
            },
            removeOnComplete: { count: 100 },  // keep last 100 completed jobs for debugging
            removeOnFail: { count: 500 },      // keep more failed jobs — useful for diagnosis
        }
    }
)