import fs from 'fs/promises'
import { logger } from '../../config/logger.js'
import { fileTypeFromFile } from "file-type";
import { ALLOWED_MIME_TYPES } from '../../middlewares/upload.middleware.js';
import { AppError } from '../errors/AppError.js';

// Deletes a file silently - never throws
// Use in cleanup paths where the file may or may not exist

export async function safeDeleteFile(filePath: string): Promise<void> {
    try {
        await fs.unlink(filePath)
    } catch (error: any) {
        if (error.code !== 'ENOENT') {
            logger.warn(`Failed to delete the file ${filePath}: ${error.message}`)
        }
    }
}

// Ensures a directory exists — creates it recursively if not.
// Call once at server startup to guarantee upload dirs exist.
export async function ensureDir(dirPath: string): Promise<void> {
    await fs.mkdir(dirPath, {recursive: true})
}

export async function verifyActualFileType(filePath: string): Promise<string> {
  const detected = await fileTypeFromFile(filePath);
  if (!detected || !ALLOWED_MIME_TYPES.has(detected.mime)) {
    throw new AppError(
      `File content does not match an allowed video format (detected: ${detected?.mime ?? 'unknown'})`,
      422,
      'INVALID_FILE_CONTENT'
    );
  }
  return detected.mime;
}
