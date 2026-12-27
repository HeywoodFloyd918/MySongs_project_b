import { describe, it, expect, vi, beforeEach } from "vitest";
import { Role } from "@prisma/client";
import { AuthService } from "../../src/modules/auth/auth.service";
import { AuthRepository } from "../../src/modules/auth/auth.repository";
import { generateRefreshToken, hashToken } from "../../src/modules/auth/token.service";
import { hashPassword } from "../../src/shared/utils/password";
import { ConflictError, UnauthorizedError } from "../../src/shared/errors/AppError";

const userFixture = (passwordHash = "hash") => ({
  id: 1,
  email: "user@example.com",
  passwordHash,
  role: Role.USER,
  createdAt: new Date(),
  updatedAt: new Date(),
});

const storedTokenFixture = (overrides: Record<string, unknown> = {}) => ({
  id: "token-id",
  userId: 1,
  tokenHash: "hash",
  expiresAt: new Date(Date.now() + 60_000),
  revoked: false,
  ...overrides,
});

describe("AuthService", () => {
  let service: AuthService;
  let repo: {
    findByEmail: ReturnType<typeof vi.fn>;
    findById: ReturnType<typeof vi.fn>;
    create: ReturnType<typeof vi.fn>;
    createRefreshToken: ReturnType<typeof vi.fn>;
    findRefreshTokenByHash: ReturnType<typeof vi.fn>;
    revokeRefreshToken: ReturnType<typeof vi.fn>;
    deleteRefreshToken: ReturnType<typeof vi.fn>;
    revokeAllUserTokens: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
    repo = {
      findByEmail: vi.fn(),
      findById: vi.fn(),
      create: vi.fn(),
      createRefreshToken: vi.fn(),
      findRefreshTokenByHash: vi.fn(),
      revokeRefreshToken: vi.fn(),
      deleteRefreshToken: vi.fn(),
      revokeAllUserTokens: vi.fn(),
    };
    service = new AuthService(repo as unknown as AuthRepository);
  });

  describe("register", () => {
    it("throws ConflictError when email is taken", async () => {
      repo.findByEmail.mockResolvedValue(userFixture());

      await expect(service.register("user@example.com", "password1")).rejects.toBeInstanceOf(
        ConflictError
      );
      expect(repo.create).not.toHaveBeenCalled();
    });

    it("creates user, stores hashed refresh token and never returns passwordHash", async () => {
      repo.findByEmail.mockResolvedValue(null);
      repo.create.mockResolvedValue(userFixture());

      const result = await service.register("user@example.com", "password1");

      expect(result.accessToken).toEqual(expect.any(String));
      expect(result.refreshToken).toEqual(expect.any(String));
      expect(result.user).not.toHaveProperty("passwordHash");
      expect(repo.createRefreshToken).toHaveBeenCalledWith(
        expect.objectContaining({ userId: 1, tokenHash: hashToken(result.refreshToken) })
      );
    });
  });

  describe("login", () => {
    it("throws UnauthorizedError on wrong password", async () => {
      repo.findByEmail.mockResolvedValue(userFixture(await hashPassword("correct-password")));

      await expect(service.login("user@example.com", "wrong-password")).rejects.toBeInstanceOf(
        UnauthorizedError
      );
    });

    it("throws UnauthorizedError on unknown email", async () => {
      repo.findByEmail.mockResolvedValue(null);

      await expect(service.login("nobody@example.com", "whatever")).rejects.toBeInstanceOf(
        UnauthorizedError
      );
    });

    it("returns tokens on valid credentials", async () => {
      repo.findByEmail.mockResolvedValue(userFixture(await hashPassword("correct-password")));

      const result = await service.login("user@example.com", "correct-password");

      expect(result.accessToken).toEqual(expect.any(String));
      expect(result.user.email).toBe("user@example.com");
    });
  });

  describe("refresh", () => {
    it("rotates the token: revokes the old one and issues a new pair", async () => {
      const { token } = generateRefreshToken(1);
      repo.findRefreshTokenByHash.mockResolvedValue(storedTokenFixture());
      repo.findById.mockResolvedValue(userFixture());

      const result = await service.refresh(token);

      expect(repo.revokeRefreshToken).toHaveBeenCalledWith("token-id");
      expect(result.refreshToken).not.toBe(token);
      expect(repo.createRefreshToken).toHaveBeenCalledTimes(1);
    });

    it("revokes all user sessions when a revoked token is reused", async () => {
      const { token } = generateRefreshToken(1);
      repo.findRefreshTokenByHash.mockResolvedValue(storedTokenFixture({ revoked: true }));

      await expect(service.refresh(token)).rejects.toBeInstanceOf(UnauthorizedError);
      expect(repo.revokeAllUserTokens).toHaveBeenCalledWith(1);
    });

    it("rejects a token that is not signed by the server", async () => {
      await expect(service.refresh("not-a-jwt")).rejects.toBeInstanceOf(UnauthorizedError);
      expect(repo.findRefreshTokenByHash).not.toHaveBeenCalled();
    });

    it("rejects a token that is unknown to the database", async () => {
      const { token } = generateRefreshToken(1);
      repo.findRefreshTokenByHash.mockResolvedValue(null);

      await expect(service.refresh(token)).rejects.toBeInstanceOf(UnauthorizedError);
    });
  });

  describe("logout", () => {
    it("deletes the stored refresh token", async () => {
      const { token } = generateRefreshToken(1);
      repo.findRefreshTokenByHash.mockResolvedValue(storedTokenFixture());

      await service.logout(token);

      expect(repo.deleteRefreshToken).toHaveBeenCalledWith("token-id");
    });
  });
});
