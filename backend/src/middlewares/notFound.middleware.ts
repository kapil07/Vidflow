import { NextFunction, Request, Response } from 'express';
import { AppError } from '../shared/errors/AppError.js';

export function notFound(req: Request, res: Response,next:NextFunction): void {
  next(new AppError(`Route ${req.method} ${req.path} not found`, 404, "NOT_FOUND"));
}
