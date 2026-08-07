import express from "express"
import cors from "cors";
import { requestIdMiddleware } from "./middlewares/requestId.middleware.js";
import { globalErrorHandler } from "./middlewares/error.middleware.js";
import { authRoutes } from "./modules/auth/auth.routes.js";
import { notFound } from "./middlewares/notFound.middleware.js";
import { videoRoutes } from "./modules/videos/video.routes.js";
import { userRoutes } from "./modules/user/user.routes.js";

export function createApp() {
    const app = express();
    app.use(cors({
        origin: true,
        credentials: true,
        allowedHeaders: ["Content-Type", "Authorization", "Range"],
        exposedHeaders: ["Content-Range", "Accept-Ranges", "Content-Length", "Content-Type"]
    }));
    app.use(express.json({ limit: '1mb' }))
    app.use(express.urlencoded({ extended: true }));
    app.use(requestIdMiddleware)
    app.get('/health', (_, res) => {
        res.json({ status: 'ok', timestamp: new Date().toISOString() })
    })
    app.use('/api/v1/auth', authRoutes);
    app.use('/api/v1/videos', videoRoutes);
    app.use('/api/v1/users', userRoutes);
    app.use(notFound);
    app.use(globalErrorHandler);
    return app
}