import { NextFunction, Request, Response } from "express";
import { catchAsync } from "../../shared/utils/asyncHandler.js";
import { UserService } from "./user.service.js";
import { sendResponse } from "../../shared/utils/sendResponse.js";

export class UserController {
    constructor(private readonly userService: UserService) { }

    getStorageInfo = catchAsync(async (req: Request, res: Response, next: NextFunction) => {
        const result = await this.userService.getStorageInfo(req.user!.id)

        sendResponse(res, 200, {
            success: true,
            message: "Storage info retrieved successfully",
            data: result
        })
    })

}