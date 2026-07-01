import path from "path";
import { createApp } from "./app.js";
import { checkDatabaseConnection, pool } from "./config/database.js";
import { config } from "./config/index.js";
import { logger } from "./config/logger.js";
import { ensureDir } from "./shared/utils/fileSystem.js";

async function main() {
    // Ensure upload directories exist before accepting any traffic
    await ensureDir(path.join(config.UPLOAD_DIR, 'raw'));
    await ensureDir(path.join(config.UPLOAD_DIR, 'processed'));

    await checkDatabaseConnection()
    const app = createApp()
    const server = app.listen(config.PORT, () => {
        logger.info(`VidFlow API running on the port ${config.PORT}`)
        logger.info(`Environment: ${config.NODE_ENV}`)
        logger.info(`Health: http://localhost:${config.PORT}/health\n`)
    });
    const shutdown = async (signal: string) => {
        logger.info(`\n${signal} received — shutting down gracefully...`);
        server.close(async () => {
            await pool.end();
            logger.info('✅ All connections closed. Process exiting.');
            process.exit(0);
        });
        setTimeout(() => {
            logger.error('Graceful shutdown timed out — forcing exit');
            process.exit(1);
        }, 30_000);
    };
    process.on('SIGTERM', () => shutdown('SIGTERM'));
    process.on('SIGINT', () => shutdown('SIGINT'));
    process.on('uncaughtException', (err) => {
        logger.error(`Uncaught exception: ${err}`);
        process.exit(1);
    });
}

main().catch(err => {
    logger.error('Failed to start server:', err)
    process.exit(1)
})