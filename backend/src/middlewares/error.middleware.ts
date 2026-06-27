import { NextFunction, Request, Response } from "express";
import { config } from "../config/index.js";
import { logger } from "../config/logger.js";
import { AppError } from "../shared/errors/AppError.js";

export const globalErrorHandler = (
    err: Error,
    req: Request,
    res: Response,
    next: NextFunction
): void => {
    if (err instanceof AppError) {
        res.status(err.statusCode).json({
            success: false,
            error: {
                code: err.errorCode,
                message: err.message
            },
            requestId: req.requestId
        })
        return;
    }

    logger.error({
        err,
        requestId: req.requestId,
        method: req.method,
        url: req.originalUrl,
    });

    res.status(500).json({
        success: false,
        error: {
            code: 'INTERNAL_SERVER_ERROR',
            message: config.NODE_ENV === 'production'
                ? 'Something went wrong'
                : err.message,

            stack: config.NODE_ENV === 'production' ? undefined : err.stack
        },
        requestId: req.requestId
    })
}