import { NextFunction, Request, Response } from "express";
import { AppError } from "../shared/errors/AppError.js";
import jwt from 'jsonwebtoken'
import { config } from "../config/index.js";

export function authenticate(req: Request, _: Response, next: NextFunction): void {
    let token: string | undefined;
    const header = req.headers.authorization;

    if (header?.startsWith('Bearer ')) {
        token = header.slice(7);
    } else if (typeof req.query.token === 'string') {
        token = req.query.token;
    }

    if (!token) {
        throw new AppError('Missing or malformed Authorization header', 401, "UNAUTHORIZED");
    }

    try {
        const payload = jwt.verify(token, config.JWT_ACCESS_SECRET) as { sub: string };
        req.user = { id: payload.sub };
        next();
    } catch (err) {
        if (err instanceof jwt.TokenExpiredError) {
            throw new AppError('Access token has expired', 401, "UNAUTHORIZED");
        }
        throw new AppError('Invalid access token', 401, "UNAUTHORIZED");
    }
}