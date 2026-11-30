import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { Role } from "@prisma/client";
import { env } from "../../config/env";
import { UnauthorizedError, ForbiddenError } from "../errors/AppError";
import { asyncHandler } from "../utils/async-handler";

export const authenticate = asyncHandler(
  async (req: Request, _res: Response, next: NextFunction) => {
    const authHeader = req.headers.authorization;
    if (!authHeader?.startsWith("Bearer ")) {
      throw new UnauthorizedError("Missing or invalid Authorization header");
    }

    const token = authHeader.slice("Bearer ".length);
    let payload: unknown;
    try {
      payload = jwt.verify(token, env.JWT_SECRET);
    } catch {
      throw new UnauthorizedError("Invalid or expired access token");
    }

    if (
      typeof payload !== "object" ||
      payload === null ||
      !("sub" in payload) ||
      !("role" in payload)
    ) {
      throw new UnauthorizedError("Malformed token payload");
    }

    req.user = {
      id: Number((payload as { sub: number }).sub),
      role: (payload as { role: Role }).role,
    };
    next();
  }
);

export const authorize =
  (...allowedRoles: Role[]) =>
  (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      next(new UnauthorizedError("Not authenticated"));
      return;
    }
    if (!allowedRoles.includes(req.user.role)) {
      next(new ForbiddenError("Insufficient permissions"));
      return;
    }
    next();
  };