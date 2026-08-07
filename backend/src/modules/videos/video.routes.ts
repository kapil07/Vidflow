import { Router } from "express";
import { authenticate } from "../../middlewares/auth.middleware.js";

import { CreateVideoSchema, ListVideosSchema, UpdateVideoSchema, VideoIdSchema } from "./video.validators.js";
import { videoController } from "./video.container.js";
import { validate } from "../../middlewares/validate.middleware.js";
import { handleUpload, validateUpload } from "../../middlewares/upload.middleware.js";
import { checkStorageQuota } from "../../middlewares/checkStorageQuota.middleware.js";

const router = Router()


router.use(authenticate)

router.get("/", validate(ListVideosSchema), videoController.list)
router.get("/:id", validate(VideoIdSchema), videoController.getById)
router.post("/", validate(CreateVideoSchema), videoController.create)
router.patch("/:id", validate(VideoIdSchema), validate(UpdateVideoSchema), videoController.update)
router.delete("/:id", validate(VideoIdSchema), videoController.delete)
router.get("/:id/status", validate(VideoIdSchema), videoController.status)
router.post("/:id/upload",
    validate(VideoIdSchema),
    checkStorageQuota,     // ← NEW: pre-flight quota check before Multer touches disk 
    handleUpload,
    validateUpload,
    videoController.upload)
router.get('/:id/stream', validate(VideoIdSchema), videoController.stream);
router.get('/:id/thumbnail', validate(VideoIdSchema), videoController.thumbnail);

export { router as videoRoutes }