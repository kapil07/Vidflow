import { NextFunction, Request, Response } from "express";
import { userRepository } from "../modules/user/user.container.js";
import { AppError } from "../shared/errors/AppError.js";


export async function checkStorageQuota(req: Request, _res: Response, next: NextFunction): Promise<void> {
    const userId = req.user!.id

    // Content - Length is set by the client before streaming the file body
    // It is an estimated, not a gurantee - the authorative check is the  
    // atmoic db update in incrementStorageUsed after upload completes

    const contentLength = parseInt(req.headers['content-length'] ?? '0', 10);

    const storage = await userRepository.getStorageInfo(userId)

    if (!storage) {
        next(new AppError('User not found ', 404, 'USER_NOT_FOUND'));
        return;
    }

    const projectedUsed = storage.storageUsed + BigInt(contentLength)

    if (projectedUsed > storage.storageLimit) {
        const usedMB = Number(storage.storageUsed) / (1024 * 1024);
        const limitMB = Number(storage.storageLimit) / (1024 * 1024);
        next(new AppError(`Storage quota exceeded. Used: ${usedMB.toFixed(0)}MB of 
        ${limitMB.toFixed(0)}MB`, 413, 'STORAGE_QUOTA_EXCEEDED'));
        return
    }

    next()

}