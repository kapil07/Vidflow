import { StorageInfo } from "./user.types.js";

export interface IUserRepository {
    getStorageInfo(userId: string): Promise<StorageInfo | null>
    incrementStorageUsed(userId: string, bytes: bigint): Promise<boolean>
    decrementStorageUsed(userId: string, bytes: bigint): Promise<void>
}