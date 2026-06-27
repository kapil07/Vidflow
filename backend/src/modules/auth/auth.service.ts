import { config } from "../../config/index.js";
import { AppError } from "../../shared/errors/AppError.js";
import { IAuthRepository } from "./auth.interface.js";
import { AuthResult, TokenPair, User } from "./auth.types.js";
import argon2 from 'argon2'
import jwt, { SignOptions } from 'jsonwebtoken'
import crypto from 'crypto'

export class AuthService {
    constructor(private readonly authRepo: IAuthRepository) { }

    async register(email: string, password: string, displayName: string): Promise<AuthResult> {
        const existingUser = await this.authRepo.findByEmail(email);

        if (existingUser) {
            throw new AppError('An account with this email already exists', 409, "CONFLICT")
        }

        const passwordHash = await argon2.hash(password, {
            type: argon2.argon2id,
            memoryCost: 65536,
            timeCost: 3,
            parallelism: 4
        });

        const user = await this.authRepo.createUser({
            email,
            passwordHash,
            displayName
        })

        const tokens = await this.issueTokenPair(user.id);
        return { user, tokens };
    }

    async login(email: string, password: string): Promise<AuthResult> {
        const user = await this.authRepo.findByEmail(email);
        // CRITICAL: always run argon2.verify even if user not found.
        // Without this, an attacker can detect valid emails by measuring response time.

        const dummyHash = '$argon2id$v=19$m=65536,t=3,p=4$dummy';
        const hashToVerify = user?.passwordHash ?? dummyHash;
        const isValid = await argon2.verify(hashToVerify, password);

        if (!user || !isValid) {
            throw new AppError('Invalid email or password', 401, "UNAUTHORIZED")
        }

        const tokens = await this.issueTokenPair(user.id)

        const { passwordHash, ...safeUser } = user

        return { user: safeUser, tokens }
    }

    async refresh(rawToken: string): Promise<TokenPair> {
        const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
        const stored = await this.authRepo.findRefreshToken(tokenHash);

        if (stored?.revokedAt) {
            await this.authRepo.revokeAllUserTokens(stored.userId)
            throw new AppError('Token revoked', 401, "UNAUTHORIZED")
        }

        if (!stored || new Date() > stored?.expiresAt) {
            throw new AppError('Invalid or expired refresh token', 401, "UNAUTHORIZED")
        }

        await this.authRepo.revokeRefreshToken(stored.id)

        return this.issueTokenPair(stored.userId);
    }

    async logout(rawToken: string): Promise<void> {
        const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
        const stored = await this.authRepo.findRefreshToken(tokenHash);
        if (stored && !stored.revokedAt) {
            await this.authRepo.revokeRefreshToken(stored.id);
        }
    }


    async getme(userId: string): Promise<User> {
        const user = await this.authRepo.findById(userId);
        if (!user) throw new AppError('User not found', 404, "USER_NOT_FOUND")
        return user
    }


    private async issueTokenPair(userId: string): Promise<TokenPair> {
        const accessToken = jwt.sign(
            { sub: userId },
            config.JWT_ACCESS_SECRET,
            { expiresIn: config.JWT_ACCESS_EXPIRES_IN as SignOptions['expiresIn'], algorithm: 'HS256' }
        );

        const rawRefreshToken = crypto.randomBytes(32).toString('hex');
        const tokenHash = crypto.createHash('sha256').update(rawRefreshToken).digest('hex');
        const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);

        await this.authRepo.createRefreshToken({ userId, tokenHash, expiresAt });

        return { accessToken, refreshToken: rawRefreshToken }
    }
}