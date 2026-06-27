// src/modules/auth/auth.routes.ts
import { Router } from 'express';
import { validate } from '../../middlewares/validate.middleware.js';
import { authController } from './auth.container.js';
import { authenticate } from '../../middlewares/auth.middleware.js';
import { loginUserSchema, refreshTokenSchema, registerUserSchema } from './auth.validator.js';


const router = Router();

router.post('/register', validate(registerUserSchema), authController.register);
router.post('/login', validate(loginUserSchema), authController.login);
router.post('/refresh', validate(refreshTokenSchema), authController.refresh);
router.post('/logout', validate(refreshTokenSchema), authController.logOut);
router.get('/me', authenticate, authController.me);

export { router as authRoutes };
