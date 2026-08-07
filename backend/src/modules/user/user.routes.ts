import { Router } from "express";
import { authenticate } from "../../middlewares/auth.middleware.js";
import { userController } from "./user.container.js";

const router = Router()

router.use(authenticate)

router.get('/me/storage', userController.getStorageInfo)

export { router as userRoutes };