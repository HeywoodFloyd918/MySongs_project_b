import jwt from "jsonwebtoken";
import crypto from "crypto";
import { Role } from "@prisma/client";
import { env } from "../../config/env";

export function generateAccessToken(userId: number, role: Role): string {
  return jwt.sign({ sub: userId, role }, env.JWT_SECRET, {
    expiresIn: env.JWT_ACCESS_EXPIRES_IN as jwt.SignOptions["expiresIn"],
  });
}

export function generateRefreshToken(userId: number): { token: string; jti: string } {
  const jti = crypto.randomUUID();
  const token = jwt.sign({ sub: userId, jti }, env.JWT_REFRESH_SECRET, {
    expiresIn: env.JWT_REFRESH_EXPIRES_IN as jwt.SignOptions["expiresIn"],
  });
  return { token, jti };
}

export function verifyRefreshToken(token: string): { sub: number; jti: string } {
  const payload = jwt.verify(token, env.JWT_REFRESH_SECRET);
  if (typeof payload !== "object" || payload === null || !("sub" in payload)) {
    throw new Error("Invalid refresh token payload");
  }
  return {
    sub: Number(payload.sub),
    jti: String((payload as { jti?: string }).jti ?? ""),
  };
}

export function hashToken(token: string): string {
  return crypto.createHash("sha256").update(token).digest("hex");
}