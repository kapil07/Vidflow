import { NextFunction, Request, Response } from "express";
import { catchAsync } from "../../shared/utils/asyncHandler.js";
import { VideoService } from "./video.service.js";
import { sendResponse } from "../../shared/utils/sendResponse.js";
import fs from 'fs'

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

    stream = catchAsync(async (req: Request, res: Response, next: NextFunction) => {

        const { filePath, fileSize, contentType } = await this.videoService.streamVideo(req.params.id as string, req.user!.id)

        const rangeHeader = req.headers.range;

        // CASE 1: No range header -- serve the fulle size
        if (!rangeHeader) {
            res.writeHead(200, {
                'Content-Type': contentType,
                'Content-Length': fileSize,
                'Accept-Ranges': 'bytes'
            });

            fs.createReadStream(filePath).pipe(res);
            return
        }

        // CASE 2: Range header present - parse it
        // Range header format: "bytes=START-END"
        // START and/or END may be missing (e.g. "bytes=500-" or "bytes=-500")
        const rawRange = rangeHeader.replace(/^bytes=/, '');
        const [rawStart, rawEnd] = rawRange.split('-');

        let start: number;
        let end: number

        // Suffix range: bytes=-500 means "last 500 bytes"
        if (rawStart === '') {
            const suffixLength = parseInt(rawEnd, 10)
            start = fileSize - suffixLength;
            end = fileSize - 1;
        } else {
            start = parseInt(rawStart, 10)
            // if end is omitted (bytes = 500-) serve to the end of the file
            end = rawEnd ? parseInt(rawEnd, 10) : fileSize - 1;
        }

        // ── CASE 3: Invalid range — 416 Range Not Satisfiable ──────────
        if (
            isNaN(start) ||
            isNaN(end) ||
            start < 0 ||
            end >= fileSize ||
            start > end
        ) {
            res.writeHead(416, {
                'Content-Range': `bytes */${fileSize}`
            });
            res.end();
            return;
        }

        // ── CASE 4: Valid range — 206 Partial Content ──────────────────
        const chunkSize = end - start + 1 // +1 because range is inclusive

        res.writeHead(206, {
            'Content-Type': contentType,
            'Content-Length': chunkSize,
            'Content-Range': `bytes ${start} - ${end}/ ${fileSize}`,
            'Accept-Ranges': 'bytes',
        })

        // Stream only the requested byte range — start and end are byte offsets
        const fileStream = fs.createReadStream(filePath, { start, end });
        fileStream.pipe(res);
    })

    thumbnail = catchAsync(async (req: Request, res: Response) => {
        const thumbnailPath =
            await this.videoService.getThumbnailPath(req.params.id as string, req.user!.id);

        res.setHeader('Content-Type', 'image/jpeg');
        fs.createReadStream(thumbnailPath).pipe(res);
    });

}