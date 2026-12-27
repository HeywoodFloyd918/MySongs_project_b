import { describe, it, expect, vi, beforeEach } from "vitest";
import { Role } from "@prisma/client";
import { PlaylistsService } from "../../src/modules/playlists/playlists.service";
import { PlaylistsRepository } from "../../src/modules/playlists/playlists.repository";
import { SongsRepository } from "../../src/modules/songs/songs.repository";
import { ConflictError, NotFoundError } from "../../src/shared/errors/AppError";

const OWNER_ID = 1;
const OTHER_USER_ID = 2;

const playlistFixture = (overrides: Record<string, unknown> = {}) => ({
  id: 1,
  name: "chill",
  color: "1, 2, 3",
  ownerId: OWNER_ID,
  songs: [],
  ...overrides,
});

describe("PlaylistsService", () => {
  let service: PlaylistsService;
  let playlistsRepo: {
    findByNameAndOwner: ReturnType<typeof vi.fn>;
    create: ReturnType<typeof vi.fn>;
    findById: ReturnType<typeof vi.fn>;
    update: ReturnType<typeof vi.fn>;
    delete: ReturnType<typeof vi.fn>;
    songInPlaylist: ReturnType<typeof vi.fn>;
    addSong: ReturnType<typeof vi.fn>;
    removeSong: ReturnType<typeof vi.fn>;
    findAll: ReturnType<typeof vi.fn>;
  };
  let songsRepo: { findById: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    playlistsRepo = {
      findByNameAndOwner: vi.fn(),
      create: vi.fn(),
      findById: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
      songInPlaylist: vi.fn(),
      addSong: vi.fn(),
      removeSong: vi.fn(),
      findAll: vi.fn(),
    };
    songsRepo = { findById: vi.fn() };
    service = new PlaylistsService(
      playlistsRepo as unknown as PlaylistsRepository,
      songsRepo as unknown as SongsRepository
    );
  });

  describe("findAll", () => {
    it("returns only own playlists for a regular user", async () => {
      playlistsRepo.findAll.mockResolvedValue([]);

      await service.findAll(OWNER_ID, Role.USER);

      expect(playlistsRepo.findAll).toHaveBeenCalledWith(OWNER_ID);
    });

    it("returns all playlists for an admin", async () => {
      playlistsRepo.findAll.mockResolvedValue([]);

      await service.findAll(OWNER_ID, Role.ADMIN);

      expect(playlistsRepo.findAll).toHaveBeenCalledWith(undefined);
    });

    it("maps songs to the { refs: { youtube, spotify } } response shape", async () => {
      playlistsRepo.findAll.mockResolvedValue([
        playlistFixture({
          songs: [
            {
              song: { id: 7, name: "Hysteria", artist: "Muse", youtube: "yt", spotify: null },
            },
          ],
        }),
      ]);

      const [playlist] = await service.findAll(OWNER_ID, Role.USER);

      expect(playlist?.songs).toEqual([
        { id: 7, name: "Hysteria", artist: "Muse", refs: { youtube: "yt", spotify: "" } },
      ]);
    });
  });

  describe("create", () => {
    it("creates playlist with random color when name is unique", async () => {
      playlistsRepo.findByNameAndOwner.mockResolvedValue(null);
      playlistsRepo.create.mockResolvedValue({
        id: 2,
        name: "chill",
        color: "1, 2, 3",
        ownerId: OWNER_ID,
      });

      const result = await service.create("chill", OWNER_ID);

      expect(result).toEqual({
        id: 2,
        name: "chill",
        color: "1, 2, 3",
        ownerId: OWNER_ID,
        songs: [],
      });
      expect(playlistsRepo.create).toHaveBeenCalledWith({
        name: "chill",
        color: expect.stringMatching(/^\d+, \d+, \d+$/),
        ownerId: OWNER_ID,
      });
    });

    it("throws ConflictError when playlist name already exists for this user", async () => {
      playlistsRepo.findByNameAndOwner.mockResolvedValue(playlistFixture());

      await expect(service.create("chill", OWNER_ID)).rejects.toBeInstanceOf(ConflictError);
      expect(playlistsRepo.create).not.toHaveBeenCalled();
    });
  });

  describe("access control", () => {
    it("hides someone else's playlist behind NotFoundError", async () => {
      playlistsRepo.findById.mockResolvedValue(playlistFixture());

      await expect(
        service.findById(1, OTHER_USER_ID, Role.USER)
      ).rejects.toBeInstanceOf(NotFoundError);
    });

    it("lets an admin read someone else's playlist", async () => {
      playlistsRepo.findById.mockResolvedValue(playlistFixture());

      await expect(service.findById(1, OTHER_USER_ID, Role.ADMIN)).resolves.toMatchObject({
        id: 1,
      });
    });

    it("does not let a user delete someone else's playlist", async () => {
      playlistsRepo.findById.mockResolvedValue(playlistFixture());

      await expect(service.delete(1, OTHER_USER_ID, Role.USER)).rejects.toBeInstanceOf(
        NotFoundError
      );
      expect(playlistsRepo.delete).not.toHaveBeenCalled();
    });
  });

  describe("update", () => {
    it("throws ConflictError when renaming to an existing name", async () => {
      playlistsRepo.findById.mockResolvedValue(playlistFixture());
      playlistsRepo.findByNameAndOwner.mockResolvedValue(playlistFixture({ id: 5, name: "rock" }));

      await expect(
        service.update(1, OWNER_ID, Role.USER, { name: "rock" })
      ).rejects.toBeInstanceOf(ConflictError);
      expect(playlistsRepo.update).not.toHaveBeenCalled();
    });

    it("updates name and color", async () => {
      playlistsRepo.findById.mockResolvedValue(playlistFixture());
      playlistsRepo.findByNameAndOwner.mockResolvedValue(null);

      await expect(
        service.update(1, OWNER_ID, Role.USER, { name: "rock", color: "10, 20, 30" })
      ).resolves.toEqual({ result: "success" });
      expect(playlistsRepo.update).toHaveBeenCalledWith(1, { name: "rock", color: "10, 20, 30" });
    });
  });

  describe("addSong", () => {
    it("throws NotFoundError when playlist does not exist", async () => {
      playlistsRepo.findById.mockResolvedValue(null);

      await expect(service.addSong(999, 1, OWNER_ID, Role.USER)).rejects.toBeInstanceOf(
        NotFoundError
      );
    });

    it("throws NotFoundError when song does not exist", async () => {
      playlistsRepo.findById.mockResolvedValue(playlistFixture());
      songsRepo.findById.mockResolvedValue(null);

      await expect(service.addSong(1, 999, OWNER_ID, Role.USER)).rejects.toBeInstanceOf(
        NotFoundError
      );
    });

    it("throws ConflictError when song already in playlist", async () => {
      playlistsRepo.findById.mockResolvedValue(playlistFixture());
      songsRepo.findById.mockResolvedValue({ id: 1 });
      playlistsRepo.songInPlaylist.mockResolvedValue({ playlistId: 1, songId: 1 });

      await expect(service.addSong(1, 1, OWNER_ID, Role.USER)).rejects.toBeInstanceOf(
        ConflictError
      );
      expect(playlistsRepo.addSong).not.toHaveBeenCalled();
    });

    it("adds song successfully when valid", async () => {
      playlistsRepo.findById.mockResolvedValue(playlistFixture());
      songsRepo.findById.mockResolvedValue({ id: 5 });
      playlistsRepo.songInPlaylist.mockResolvedValue(null);
      playlistsRepo.addSong.mockResolvedValue({ playlistId: 1, songId: 5 });

      await expect(service.addSong(1, 5, OWNER_ID, Role.USER)).resolves.toEqual({
        result: "success",
      });
      expect(playlistsRepo.addSong).toHaveBeenCalledWith(1, 5);
    });
  });

  describe("removeSong", () => {
    it("throws NotFoundError when song is not in playlist", async () => {
      playlistsRepo.findById.mockResolvedValue(playlistFixture());
      playlistsRepo.songInPlaylist.mockResolvedValue(null);

      await expect(service.removeSong(1, 5, OWNER_ID, Role.USER)).rejects.toBeInstanceOf(
        NotFoundError
      );
      expect(playlistsRepo.removeSong).not.toHaveBeenCalled();
    });

    it("removes song when it is in playlist", async () => {
      playlistsRepo.findById.mockResolvedValue(playlistFixture());
      playlistsRepo.songInPlaylist.mockResolvedValue({ playlistId: 1, songId: 5 });

      await expect(service.removeSong(1, 5, OWNER_ID, Role.USER)).resolves.toEqual({
        result: "success",
      });
      expect(playlistsRepo.removeSong).toHaveBeenCalledWith(1, 5);
    });
  });
});
