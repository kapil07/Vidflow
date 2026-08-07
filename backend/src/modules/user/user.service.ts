import { AppError } from "../../shared/errors/AppError.js";
import { IUserRepository } from "./user.interface.js";
import { StorageInfoData } from "./user.types.js";

export class UserService {
    constructor(private readonly userRepo: IUserRepository) { }

    async getStorageInfo(userId: string): Promise<StorageInfoData> {
        const storage = await this.userRepo.getStorageInfo(userId);

        if (!storage) {
            throw new AppError('User not found', 404, 'USER_NOT_FOUND')
        }

        return {
            storageUsed: Number(storage.storageUsed),
            storageLimit: Number(storage.storageLimit),
            storageUsedMB: Number(storage.storageUsed) / (1024 * 1024),
            storageLimitMB: Number(storage.storageLimit) / (1024 * 1024),
            percentageUsed: Number(storage.storageUsed) / Number(storage.storageLimit) * 100,
            remainingBytes: Number(storage.storageLimit - storage.storageUsed),
        }
    }
}