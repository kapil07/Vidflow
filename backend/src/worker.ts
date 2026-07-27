import path from "path";
import { ensureDir } from "./shared/utils/fileSystem.js";
import { config } from "./config/index.js";
import { checkDatabaseConnection, pool } from "./config/database.js";
import { checkRedisConnection, redisConnection } from "./config/redis.js";
import { logger } from "./config/logger.js";
import { videoProcessingWorker } from "./jobs/video-processing.worker.js";

async function main() {
    await ensureDir(path.join(config.UPLOAD_DIR, 'processed'));
    await checkDatabaseConnection()
    await checkRedisConnection()

    logger.info('Video processing worker started');
    logger.info(`Concurrency: ${config.FFMPEG_CONCURRENCY}`);


    const shutdown = async (signal: string) => {
        logger.info(`${signal} received — shutting down worker gracefully...`);
        // Worker.close() waits for in-flight jobs to finish before resolving
        await videoProcessingWorker.close();
        await pool.end();
        redisConnection.disconnect();
        logger.info('Worker shut down cleanly');
        process.exit(0);
    };

    process.on('SIGTERM', () => shutdown('SIGTERM'));
    process.on('SIGINT', () => shutdown('SIGINT'));
    process.on('uncaughtException', (err) => {
        logger.error(`Uncaught exception in worker: ${err}`);
        process.exit(1);
    });
}
main().catch((err) => {
    logger.error('Failed to start worker:', err);
    process.exit(1);
});
