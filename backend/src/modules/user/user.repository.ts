import { Pool } from "pg";
import { IUserRepository } from "./user.interface.js";
import { StorageInfo } from "./user.types.js";

export class UserRepository implements IUserRepository {
    constructor(private readonly pool: Pool) { }

    async getStorageInfo(userId: string): Promise<StorageInfo | null> {
        const result = await this.pool.query(
            `SELECT storage_used, storage_limit FROM users WHERE id = $1`,
            [userId]
        );

        if (!result.rows[0]) return null

        return {
            storageUsed: result.rows[0].storage_used,
            storageLimit: result.rows[0].storage_limit
        }
    }

    // Atomically increments storage_used
    // Return true if successfull, false if the increment would exceed storage_limit
    // THE where clause enforces the quota at the db level - no race conditions
    async incrementStorageUsed(userId: string, bytes: bigint): Promise<boolean> {
        const result = await this.pool.query(
            `UPDATE users 
            SET storage_used  = storage_used + $1
            WHERE id  = $2
                AND storage_used + $1 <= storage_limit`,
            [bytes, userId]
        )

        return (result.rowCount ?? 0) > 0
    }

    // Atomically decrements storage_used
    // Greatest prevents going below zero - a safety guard
    async decrementStorageUsed(userId: string, bytes: bigint): Promise<void> {
        await this.pool.query(
            `UPDATE users
            SET storage_used = GREATEST(0, storage_used - $1)
            WHERE id = $2`,
            [bytes, userId]
        )
    }
}