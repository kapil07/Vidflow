import z from "zod";
import dotenv from "dotenv"
import { logger } from "./logger.js";

dotenv.config()

const envSchema = z.object({
    NODE_ENV: z.enum(["development", "production", "test"]),
    PORT: z.coerce.number().min(1).max(65535).default(4000),
    DATABASE_URL: z.url('DATABASE_URL Must be a valid PostgreSql URL'),
    JWT_ACCESS_SECRET: z.string().min(32, 'JWT_ACCESS_SECRET must be at least 32 characters long'),
    JWT_REFRESH_SECRET: z.string().min(32, 'JWT_REFRESH_SECRET must be at least 32 characters long'),
    JWT_ACCESS_EXPIRES_IN: z.string(),
    JWT_REFRESH_EXPIRES_IN: z.string(),
    UPLOAD_DIR: z.string().default('./uploads'),
    MAX_FILE_SIZE_MB: z.coerce.number(),
    REDIS_URL:z.url('REDIS_URL Must be a valid Redis connection URL').default('redis://localhost:6379'),
    FFMPEG_CONCURRENCY: z.coerce.number().min(1).max(10).default(2),
})

const result = envSchema.safeParse(process.env)

if(!result.success) {
    logger.error("\n Environment configurations is not valid:\n");
    const errors = z.flattenError(result.error);
    Object.entries(errors.fieldErrors).forEach(([key, messages]) => {
        logger.error(` ${key}: ${messages?.join(', ')}`);
    })
    logger.error('\n Fix the above variables in your .env file. \n')
    process.exit(1)
}

export const config = result.data
export type Config = typeof config