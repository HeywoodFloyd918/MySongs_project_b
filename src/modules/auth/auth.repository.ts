import { prisma } from "../../infrastructure/database/prisma";
import { Role } from "@prisma/client";

export class AuthRepository {
  async findByEmail(email: string) {
    return prisma.user.findUnique({ where: { email } });
  }

  async findById(id: number) {
    return prisma.user.findUnique({ where: { id } });
  }

  async create(data: { email: string; passwordHash: string; role?: Role }) {
    return prisma.user.create({ data });
  }

  async createRefreshToken(data: {
    userId: number;
    tokenHash: string;
    expiresAt: Date;
    userAgent?: string;
    ip?: string;
  }) {
    return prisma.refreshToken.create({ data });
  }

  async findRefreshTokenByHash(tokenHash: string) {
    return prisma.refreshToken.findUnique({ where: { tokenHash } });
  }

  async revokeRefreshToken(id: string) {
    return prisma.refreshToken.update({ where: { id }, data: { revoked: true } });
  }

  async deleteRefreshToken(id: string) {
    return prisma.refreshToken.delete({ where: { id } });
  }

  async revokeAllUserTokens(userId: number) {
    return prisma.refreshToken.updateMany({
      where: { userId, revoked: false },
      data: { revoked: true },
    });
  }
}