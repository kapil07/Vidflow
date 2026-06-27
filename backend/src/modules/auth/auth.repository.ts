import { Pool } from "pg";
import { IAuthRepository } from "./auth.interface.js";
import { CreateRefreshTokenData, CreateUserData, RefreshToken, User, UserWithPassword } from "./auth.types.js";

export class AuthRepository implements IAuthRepository {
    constructor(private readonly pool: Pool) { }

    // Maps  snake_case DB columns --> camaelcase TS types
    private mapRowToUser(row: Record<string, any>): UserWithPassword {
        return {
            id: row.id,
            email: row.email,
            passwordHash: row.password_hash,
            displayName: row.display_name,
            avatarUrl: row.avatar_url,
            storageUsed: row.storage_used,
            storageLimit: row.storage_limit,
            isVerified: row.is_verified,
            createdAt: row.created_at,
            updatedAt: row.updated_at
        }
    }

    async findByEmail(email: string): Promise<UserWithPassword | null> {
        const result = await this.pool.query(
            `SELECT id, email, password_hash, display_name, avatar_url,
                    storage_used, storage_limit, is_verified,created_at, updated_at
            FROM users WHERE email = $1`,
            [email]
        );

        return result.rows[0] ? this.mapRowToUser(result.rows[0]) : null;
    }

    async findById(id: string): Promise<User | null> {
        const result = await this.pool.query(
            `SELECT id, email, display_name, avatar_url,
                    storage_used, storage_limit, is_verified,created_at, updated_at
            FROM users WHERE id = $1`,
            [id]
        );

        if (!result.rows[0]) return null;

        const user = this.mapRowToUser({ ...result.rows[0], password_hash: '' });
        return user as User
    }

    async createUser(data: CreateUserData): Promise<User> {
        const result = await this.pool.query(
            `INSERT INTO users (email, password_hash, display_name)
             VALUES ($1, $2, $3) 
             RETURNING id, email, display_name, avatar_url,
                storage_used, storage_limit, is_verified, created_at, updated_at`,
            [data.email, data.passwordHash, data.displayName]
        )
        const { passwordHash, ...user } = this.mapRowToUser({ ...result.rows[0], password_hash: '' });
        return user as User
    }

    async createRefreshToken(data: CreateRefreshTokenData): Promise<void> {
        await this.pool.query(
            `INSERT INTO refresh_tokens (user_id, token_hash, expires_at, device_info)
             VALUES ($1, $2, $3, $4)`,
            [data.userId, data.tokenHash, data.expiresAt, data.deviceInfo ?? null]
        );
    }

    async findRefreshToken(tokenHash: string): Promise<RefreshToken | null> {
        const result = await this.pool.query(
            `SELECT id, user_id, token_hash, device_info, expires_at, revoked_at, created_at
             FROM refresh_tokens WHERE token_hash = $1`,
            [tokenHash]
        );

        if (!result.rows[0]) return null;
        const row = result.rows[0];
        return {
            id: row.id,
            userId: row.user_id,
            tokenHash: row.token_hash,
            deviceInfo: row.device_info,
            expiresAt: row.expires_at,
            revokedAt: row.revoked_at,
            createdAt: row.created_at,
        };
    }

    async revokeRefreshToken(id: string): Promise<void> {
        await this.pool.query(
            `UPDATE refresh_tokens SET revoked_at = now() WHERE id = $1`,
            [id]
        );
    }

    async revokeAllUserTokens(userId: string): Promise<void> {
        await this.pool.query(
            `UPDATE refresh_tokens SET revoked_at = now()
       WHERE user_id = $1 AND revoked_at IS NULL`,
            [userId]
        );
    }

}