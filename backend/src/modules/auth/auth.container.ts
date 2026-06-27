import { pool } from "../../config/database.js";
import { AuthController } from "./auth.controller.js";
import { AuthRepository } from "./auth.repository.js";
import { AuthService } from "./auth.service.js";

// Wire the dependency chain: pool → repository → service → controller
// pool is injected into repository (not imported directly inside it)
// IAuthRepository interface is what service actually depends on

const authRepository = new AuthRepository(pool)
const authService = new AuthService(authRepository)
const authController = new AuthController(authService)

export {authService, authController}
