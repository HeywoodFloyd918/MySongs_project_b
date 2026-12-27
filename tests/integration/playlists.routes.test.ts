import { describe, it, expect, vi } from "vitest";
import request from "supertest";
import { Role } from "@prisma/client";

vi.mock("../../src/infrastructure/database/prisma", () => ({
  prisma: {
    playlist: {
      findMany: vi.fn().mockResolvedValue([
        {
          id: 1,
          name: "summer vibe",
          color: "48, 213, 200",
          ownerId: 1,
          songs: [
            {
              song: {
                id: 31,
                name: "Blue Monday",
                artist: "New Order",
                youtube: "9GMjH1nR0ds",
                spotify: "6hHc7Pks7wtBIW8Z6A0iFq",
              },
            },
          ],
        },
      ]),
      findUnique: vi.fn(),
    },
  },
}));

import { app } from "../../src/app";
import { generateAccessToken } from "../../src/modules/auth/token.service";

describe("GET /api/playlists", () => {
  it("returns 401 without access token", async () => {
    const res = await request(app).get("/api/playlists");
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe("UNAUTHORIZED");
  });

  it("returns 401 with an invalid access token", async () => {
    const res = await request(app)
      .get("/api/playlists")
      .set("Authorization", "Bearer not-a-real-token");
    expect(res.status).toBe(401);
  });

  it("returns user's playlists with a valid access token", async () => {
    const token = generateAccessToken(1, Role.USER);

    const res = await request(app).get("/api/playlists").set("Authorization", `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body[0]).toMatchObject({
      id: 1,
      name: "summer vibe",
      songs: [{ id: 31, refs: { youtube: "9GMjH1nR0ds", spotify: "6hHc7Pks7wtBIW8Z6A0iFq" } }],
    });
  });

  it("forbids /admin/all for a regular user", async () => {
    const token = generateAccessToken(1, Role.USER);

    const res = await request(app)
      .get("/api/playlists/admin/all")
      .set("Authorization", `Bearer ${token}`);

    expect(res.status).toBe(403);
  });

  it("validates body when creating a playlist", async () => {
    const token = generateAccessToken(1, Role.USER);

    const res = await request(app)
      .post("/api/playlists")
      .set("Authorization", `Bearer ${token}`)
      .send({ name: "" });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("VALIDATION_ERROR");
  });
});

describe("common error handling", () => {
  it("returns JSON 404 for unknown routes", async () => {
    const res = await request(app).get("/api/unknown");
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe("NOT_FOUND");
  });

  it("returns 400 for malformed JSON body", async () => {
    const res = await request(app)
      .post("/api/auth/login")
      .set("Content-Type", "application/json")
      .send("{ broken json");
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("BAD_REQUEST");
  });
});
