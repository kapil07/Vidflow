import { pool } from "../../config/database.js";
import { UserRepository } from "../user/user.repository.js";
import { VideoController } from "./video.controller.js";
import { VideoRepository } from "./video.repository.js";
import { VideoService } from "./video.service.js";

const videoRepository = new VideoRepository(pool);
const userRepository = new UserRepository(pool)
const videoService = new VideoService(videoRepository,userRepository)
const videoController = new VideoController(videoService)

export {videoService, videoController, videoRepository }