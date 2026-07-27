// What goes INTO the queue when a job is added
export interface VideoProcessingJobData {
    videoId: string
}

// Named constants for job/queue names — avoid magic strings scattered
// across queue.add() calls and worker job handlers

export const VIDEO_PROCESSING_JOB = 'process-video' as const
export const VIDEO_PROCESSING_QUEUE = 'video-processing' as const