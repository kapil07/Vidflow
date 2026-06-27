import { Router } from "express";
import { authenticate } from "../../middlewares/auth.middleware.js";

import { CreateVideoSchema, ListVideosSchema, UpdateVideoSchema, VideoIdSchema } from "./video.validators.js";
import { videoController } from "./video.container.js";
import { validate } from "../../middlewares/validate.middleware.js";

const router = Router()

router.use(authenticate)

router.get("/", validate(ListVideosSchema),videoController.list)
router.get("/:id", validate(VideoIdSchema), videoController.getById)
router.post("/", validate(CreateVideoSchema), videoController.create)
router.patch("/:id", validate(VideoIdSchema),validate(UpdateVideoSchema), videoController.update)
router.delete("/:id", validate(VideoIdSchema), videoController.delete)
router.get("/:id/status", validate(VideoIdSchema), videoController.status)

export {router as videoRoutes}