import { CreateRefreshTokenData, CreateUserData, RefreshToken, User, UserWithPassword } from "./auth.types.js";

export interface IAuthRepository {
    findByEmail(email: string): Promise<UserWithPassword | null>
    findById(id: string): Promise<User | null>;
    createUser(data: CreateUserData): Promise<User>;
    createRefreshToken(data: CreateRefreshTokenData): Promise<void>;
    findRefreshToken(tokenHash: string): Promise<RefreshToken | null>;
    revokeRefreshToken(id: string): Promise<void>;
    revokeAllUserTokens(userId: string): Promise<void>
}