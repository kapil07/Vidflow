import { NextFunction, Request, Response } from "express";
import { catchAsync } from "../../shared/utils/asyncHandler.js";
import { VideoService } from "./video.service.js";
import { sendResponse } from "../../shared/utils/sendResponse.js";

export class VideoController {
    constructor(private readonly videoService: VideoService) { }

    create = catchAsync(async (req: Request, res: Response, next: NextFunction) => {
        const video = await this.videoService.createVideo(req.user!.id, req.body)

        sendResponse(res, 201, {
            success: true,
            message: "Video created successfully",
            data: video
        })
    })

    list = catchAsync(async (req: Request, res: Response, next: NextFunction) => {
        const page = parseInt(req.query.page as string) || 1
        const limit = parseInt(req.query.limit as string) || 10

        const result = await this.videoService.listVideos(req.user!.id, { page, limit, status: req.query.status as string })
        sendResponse(res, 200, {
            success: true,
            message: "Videos retrieved successfully",
            data: result
        })
    })

    getById = catchAsync(async (req: Request, res: Response, next: NextFunction) => {
        const video = await this.videoService.getVideo(req.params.id as string, req.user!.id)
        sendResponse(res, 200, {
            success: true,
            message: "Video retrieved successfully",
            data: video
        })
    })

    update = catchAsync(async (req: Request, res: Response, next: NextFunction) => {
        const video = await this.videoService.updateVideo(req.params.id as string, req.user!.id, req.body)
        sendResponse(res, 200, {
            success: true,
            message: "Video updated successfully",
            data: video
        })
    })

    delete = catchAsync(async (req: Request, res: Response, next: NextFunction) => {
        await this.videoService.deleteVideo(req.params.id as string, req.user!.id)
        sendResponse(res, 200, {
            success: true,
            message: "Video deleted successfully"
        })
    })

    status = catchAsync(async (req: Request, res: Response, next: NextFunction) => {
        const status = await this.videoService.getVideoStatus(req.params.id as string, req.user!.id)
        sendResponse(res, 200, {
            success: true,
            message: "Video status retrieved successfully",
            data: status
        })
    })

    upload = catchAsync(async (req: Request, res: Response, next: NextFunction) => {
        // req.file is set by Multer middleware
        // validateUpload middleware gurantees req.file exists here

        const video = await this.videoService.processUpload(req.params.id as string, req.user!.id, req.file as Express.Multer.File);

        sendResponse(res, 200, {
            success: true,
            message: 'Video uploaded and queued for processing',
            data: video
        })
    })
}