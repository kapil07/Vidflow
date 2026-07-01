import multer, { FileFilterCallback } from "multer";
import { config } from "../config/index.js";
import path from "path";
import { v4 as uuidv4 } from "uuid";
import { AppError } from "../shared/errors/AppError.js";
import { NextFunction, Request, Response } from "express";
import { safeDeleteFile, verifyActualFileType } from "../shared/utils/fileSystem.js";


// Allowed MIME types — only real video formats
export const ALLOWED_MIME_TYPES = new Set([
    'video/mp4',
    'video/webm',
    'video/quicktime',   // .mov
    'video/x-msvideo',   // .avi
    'video/x-matroska',  // .mkv
    'video/mpeg',
]);

const storage = multer.diskStorage({
    destination: (_req, _file, cb) => {
        // All raw uploads go here — Phase 4 FFmpeg output goes to uploads/processed/
        cb(null, config.UPLOAD_DIR + '/raw');
    },
    filename: (_req, file, cb) => {
        // UUID filename + original extension
        // Never use file.originalname — path traversal risk
        const ext = path.extname(file.originalname).toLowerCase();
        cb(null, `${uuidv4()}${ext}`);
    }
});

// Multer instance — note: fileFilter here only catches issues Multer can see
// (Content-Type header). A more thorough MIME check is done in validateUpload.

export const uploadMiddleware = multer({
    storage,
    limits: {
        fileSize: config.MAX_FILE_SIZE_MB * 1024 * 1024, // convert MB → bytes
        files: 1 // only one file per request
    },
    fileFilter: (_req, file, cb: FileFilterCallback) => {
        if (ALLOWED_MIME_TYPES.has(file.mimetype)) {
            cb(null, true);
        } else {
            cb(new AppError(
                `File type ${file.mimetype} is not allowed. Allowed types: mp4, webm, mov, avi, mkv, mpeg`,
                415,
                'UNSUPPORTED_MEDIA_TYPE'
            ));
        }
    },
}).single('video');   // field name in the multipart form must be "video"

// Wraps Multer in a proper error handler that catches MulterError
// Multer throws its own error class — map it to AppError here
export function handleUpload(req: Request, res: Response, next: NextFunction): void {
    uploadMiddleware(req, res, (err) => {
        if (!err) {
            next();
            return;
        }
        if (err instanceof multer.MulterError) {
            if (err.code === 'LIMIT_FILE_SIZE') {
                next(new AppError(
                    `File exceeds maximum size of ${config.MAX_FILE_SIZE_MB}MB`,
                    413,
                    'FILE_TOO_LARGE'
                ));
                return;
            }
            next(new AppError(`Upload error: ${err.message}`, 400, 'UPLOAD_ERROR'));
            return;
        }
        next(err);   // AppError from fileFilter passes through here
    });
}


// Runs AFTER Multer — validates the file is actually present and MIME is confirmed
export async function validateUpload(
    req: Request, _res: Response, next: NextFunction
): Promise<void> {
    if (!req.file) {
        next(new AppError('No file uploaded. Include a video file in the "video" field.', 400, 'NO_FILE'));
        return;
    }

    try {
        await verifyActualFileType(req.file.path);
    } catch (err) {
        await safeDeleteFile(req.file.path);
        next(err);
        return;
    }

    next();
}
