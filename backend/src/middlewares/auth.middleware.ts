import { NextFunction, Request, Response } from "express";
import { AppError } from "../shared/errors/AppError.js";
import jwt from 'jsonwebtoken'
import { config } from "../config/index.js";

export function authenticate(req: Request, _: Response, next: NextFunction): void {
    const header = req.headers.authorization;

    if (!header?.startsWith('Bearer ')) {
        throw new AppError('Missing or malformed Authorization header', 401, "UNAUTHORIZED")
    }
    try {
        const token = header.slice(7);
        const payload = jwt.verify(token, config.JWT_ACCESS_SECRET) as { sub: string }
        req.user = { id: payload.sub };
        next()
    } catch (err) {
        if (err instanceof jwt.TokenExpiredError) {
            throw new AppError('Access token has expired', 401, "UNAUTHORIZED");
        }
        throw new AppError('Invalid access token', 401, "UNAUTHORIZED");

    }
}