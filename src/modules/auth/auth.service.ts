import { Role, User } from "@prisma/client";
import { AuthRepository } from "./auth.repository";
import { hashPassword, verifyPassword } from "../../shared/utils/password";
import {
  generateAccessToken,
  generateRefreshToken,
  hashToken,
  verifyRefreshToken,
} from "./token.service";
import { ConflictError, UnauthorizedError } from "../../shared/errors/AppError";
import { durationToMs } from "../../shared/utils/duration";
import { env } from "../../config/env";

type SafeUser = Omit<User, "passwordHash">;
type AuthResult = { accessToken: string; refreshToken: string; user: SafeUser };

const REFRESH_TTL_MS = durationToMs(env.JWT_REFRESH_EXPIRES_IN);

export class AuthService {
  constructor(private readonly repo: AuthRepository) {}

  async register(
    email: string,
    password: string,
    userAgent?: string,
    ip?: string
  ): Promise<AuthResult> {
    const existing = await this.repo.findByEmail(email);
    if (existing) throw new ConflictError("Email already in use");

    const passwordHash = await hashPassword(password);
    const user = await this.repo.create({ email, passwordHash, role: Role.USER });

    const tokens = await this.createTokens(user, userAgent, ip);
    return { ...tokens, user: this.sanitize(user) };
  }

  async login(
    email: string,
    password: string,
    userAgent?: string,
    ip?: string
  ): Promise<AuthResult> {
    const user = await this.repo.findByEmail(email);
    if (!user) throw new UnauthorizedError("Invalid credentials");

    const valid = await verifyPassword(password, user.passwordHash);
    if (!valid) throw new UnauthorizedError("Invalid credentials");

    const tokens = await this.createTokens(user, userAgent, ip);
    return { ...tokens, user: this.sanitize(user) };
  }

  async refresh(
    refreshToken: string,
    userAgent?: string,
    ip?: string
  ): Promise<{ accessToken: string; refreshToken: string }> {
    let payload: { sub: number; jti: string };
    try {
      payload = verifyRefreshToken(refreshToken);
    } catch {
      throw new UnauthorizedError("Invalid refresh token");
    }

    const tokenHash = hashToken(refreshToken);
    const stored = await this.repo.findRefreshTokenByHash(tokenHash);

    if (!stored) {
      // Токена нет в БД — истёк / logout / удалён. Просто 401.
      throw new UnauthorizedError("Invalid refresh token");
    }

    if (stored.revoked) {
      // Reuse detection: этот токен уже был использован (ротация) → возможна кража
      await this.repo.revokeAllUserTokens(payload.sub);
      throw new UnauthorizedError("Refresh token revoked or reused");
    }

    if (stored.expiresAt < new Date()) {
      await this.repo.revokeRefreshToken(stored.id);
      throw new UnauthorizedError("Refresh token expired");
    }

    // Rotation: помечаем текущий revoked, выдаём новый
    await this.repo.revokeRefreshToken(stored.id);

    const user = await this.repo.findById(payload.sub);
    if (!user) throw new UnauthorizedError("User not found");

    return this.createTokens(user, userAgent, ip);
  }

  async logout(refreshToken: string): Promise<void> {
    const tokenHash = hashToken(refreshToken);
    const stored = await this.repo.findRefreshTokenByHash(tokenHash);
    // Logout → удаляем токен (не помечаем revoked), чтобы не триггерить reuse detection
    if (stored) await this.repo.deleteRefreshToken(stored.id);
  }

  async getMe(userId: number): Promise<SafeUser> {
    const user = await this.repo.findById(userId);
    if (!user) throw new UnauthorizedError("User not found");
    return this.sanitize(user);
  }

  private async createTokens(
    user: User,
    userAgent?: string,
    ip?: string
  ): Promise<{ accessToken: string; refreshToken: string }> {
    const accessToken = generateAccessToken(user.id, user.role);
    const { token: refreshToken } = generateRefreshToken(user.id);
    const tokenHash = hashToken(refreshToken);

    await this.repo.createRefreshToken({
      userId: user.id,
      tokenHash,
      expiresAt: new Date(Date.now() + REFRESH_TTL_MS),
      userAgent,
      ip,
    });

    return { accessToken, refreshToken };
  }

  private sanitize(user: User): SafeUser {
    const { passwordHash: _, ...rest } = user;
    return rest;
  }
}