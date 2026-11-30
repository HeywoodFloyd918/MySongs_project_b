import { describe, it, expect, vi } from "vitest";
import request from "supertest";

vi.mock("../../src/infrastructure/database/prisma", () => ({
  prisma: {
    song: {
      findMany: vi.fn().mockResolvedValue([
        {
          id: 1,
          name: "Creep",
          artist: "Radiohead",
          youtube: "XFkzRNyygfk",
          spotify: "70LcF31zb1H0PyJoS1Sx1r",
        },
      ]),
      findUnique: vi.fn(),
    },
    playlist: { findMany: vi.fn().mockResolvedValue([]), findUnique: vi.fn() },
  },
}));

import { app } from "../../src/app";

describe("GET /health", () => {
  it("returns ok", async () => {
    const res = await request(app).get("/health");
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: "ok" });
  });
});

describe("GET /api/songs", () => {
  it("returns songs list", async () => {
    const res = await request(app).get("/api/songs");
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body[0]).toMatchObject({
      id: 1,
      name: "Creep",
      artist: "Radiohead",
      refs: { youtube: "XFkzRNyygfk", spotify: "70LcF31zb1H0PyJoS1Sx1r" },
    });
  });

  it("validates query params", async () => {
    const res = await request(app).get("/api/songs?find_name=");
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("VALIDATION_ERROR");
  });
});