import { NextFunction, Request, Response } from "express";
import z from "zod";
import { AppError } from "../shared/errors/AppError.js";

export const validate = (schema: z.ZodType<any>) => {
    return (req: Request, _: Response, next: NextFunction): void => {
        const result = schema.safeParse({ body: req.body, params: req.params, query: req.query })

        if (!result.success) {
            const errors = result.error.issues.map((err) => ({
                field: err.path.join(""),
                message: err.message,
            }));

            throw new AppError(
                errors.map((e) => `${e.field}: ${e.message}`).join(", "),
                400,
                "VALIDATION_ERROR"
            );
        }
        if (result.data.body !== undefined) {
            req.body = result.data.body;
        }

        next();
    }
}