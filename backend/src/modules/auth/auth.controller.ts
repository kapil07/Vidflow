import { NextFunction, Request, Response } from "express";
import { catchAsync } from "../../shared/utils/asyncHandler.js";
import { AuthService } from "./auth.service.js";
import { sendResponse } from "../../shared/utils/sendResponse.js";

export class AuthController {
    constructor(private readonly authService: AuthService) { }

    register = catchAsync(async (req: Request, res: Response, next: NextFunction) => {
        const { email, password, displayName } = req.body;
        const result = await this.authService.register(email, password, displayName);
        sendResponse(res, 201, {
            success: true,
            message: "User registered successfully",
            data: result
        })
    })

    login = catchAsync(async (req: Request, res: Response, next: NextFunction) => {
        const { email, password } = req.body;
        const result = await this.authService.login(email, password);
        sendResponse(res, 200, {
            success: true,
            message: "User logged in successfully",
            data: result
        })
    })

    refresh = catchAsync(async (req: Request, res: Response) => {
        const { refreshToken } = req.body;
        const tokens = await this.authService.refresh(refreshToken);
        sendResponse(res, 200, {
            success: true,
            message: "Tokens refreshed successfully",
            data: tokens
        })
    });

    logOut = catchAsync(async (req: Request, res: Response) => {
        const { refreshToken } = req.body;
        await this.authService.logout(refreshToken);
        sendResponse(res, 200, {
            success: true,
            message: "User logged out successfully"
        })
    })

    me = catchAsync(async (req: Request, res: Response) => {
        const user = await this.authService.getme(req.user!.id);
        sendResponse(res, 200, {
            success: true,
            message: "User found successfully",
            data: user
        })
    })


}