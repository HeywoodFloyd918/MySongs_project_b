import { Router } from "express";
import rateLimit from "express-rate-limit";
import { AuthController } from "./auth.controller";
import { AuthService } from "./auth.service";
import { AuthRepository } from "./auth.repository";
import { validate } from "../../shared/middleware/validate";
import { authenticate } from "../../shared/middleware/auth";
import { registerSchema, loginSchema } from "./auth.schemas";

const rateLimitedMessage = {
  success: false,
  error: { code: "RATE_LIMITED", message: "Too many attempts, try again later" },
};

const strictLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: rateLimitedMessage,
});

// Для логина считаем только неудачные попытки (защита от перебора паролей),
// чтобы обычный пользователь не упирался в лимит, просто заходя в аккаунт
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  skipSuccessfulRequests: true,
  message: rateLimitedMessage,
});

const refreshLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 100,
  standardHeaders: true,
  legacyHeaders: false,
});

const repo = new AuthRepository();
const service = new AuthService(repo);
const controller = new AuthController(service);

export const authRouter = Router();

authRouter.post("/register", strictLimiter, validate(registerSchema), controller.register);
authRouter.post("/login", loginLimiter, validate(loginSchema), controller.login);
authRouter.post("/refresh", refreshLimiter, controller.refresh);
authRouter.post("/logout", controller.logout);
authRouter.get("/me", authenticate, controller.me);