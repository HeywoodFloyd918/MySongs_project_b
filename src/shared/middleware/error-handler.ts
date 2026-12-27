import { Request, Response, NextFunction } from "express";
import { Prisma } from "@prisma/client";
import { AppError, NotFoundError } from "../errors/AppError";
import { logger } from "../../config/logger";

// Срабатывает, если ни один роутер не обработал запрос
export const notFoundHandler = (req: Request, _res: Response, next: NextFunction): void => {
  next(new NotFoundError(`Route ${req.method} ${req.originalUrl} not found`));
};

// express.json() выбрасывает такую ошибку на битом JSON в теле запроса
const isJsonSyntaxError = (err: Error): boolean =>
  err instanceof SyntaxError && (err as { type?: string }).type === "entity.parse.failed";

export const errorHandler = (
  err: Error,
  _req: Request,
  res: Response,
  _next: NextFunction
): void => {
  if (err instanceof AppError) {
    res.status(err.statusCode).json({
      success: false,
      error: { code: err.code, message: err.message, details: err.details },
    });
    return;
  }

  if (isJsonSyntaxError(err)) {
    res.status(400).json({
      success: false,
      error: { code: "BAD_REQUEST", message: "Malformed JSON in request body" },
    });
    return;
  }

  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === "P2002") {
      res.status(409).json({
        success: false,
        error: { code: "CONFLICT", message: "Unique constraint violation", details: err.meta },
      });
      return;
    }
    if (err.code === "P2025") {
      res.status(404).json({
        success: false,
        error: { code: "NOT_FOUND", message: "Record not found" },
      });
      return;
    }
    if (err.code === "P2003") {
      res.status(400).json({
        success: false,
        error: { code: "BAD_REQUEST", message: "Foreign key constraint violation" },
      });
      return;
    }
  }

  logger.error({ err }, "Unexpected error");
  res.status(500).json({
    success: false,
    error: { code: "INTERNAL_ERROR", message: "Internal server error" },
  });
};