import { describe, it, expect, vi, beforeEach } from "vitest";
import { PlaylistsService } from "../../src/modules/playlists/playlists.service";
import { PlaylistsRepository } from "../../src/modules/playlists/playlists.repository";
import { SongsRepository } from "../../src/modules/songs/songs.repository";
import { ConflictError, NotFoundError } from "../../src/shared/errors/AppError";

describe("PlaylistsService", () => {
  let service: PlaylistsService;
  let playlistsRepo: {
    findByName: ReturnType<typeof vi.fn>;
    create: ReturnType<typeof vi.fn>;
    findById: ReturnType<typeof vi.fn>;
    songInPlaylist: ReturnType<typeof vi.fn>;
    addSong: ReturnType<typeof vi.fn>;
    removeSong: ReturnType<typeof vi.fn>;
    findAll: ReturnType<typeof vi.fn>;
  };
  let songsRepo: { findById: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    playlistsRepo = {
      findByName: vi.fn(),
      create: vi.fn(),
      findById: vi.fn(),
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

  it("creates playlist with random color when name is unique", async () => {
    playlistsRepo.findByName.mockResolvedValue(null);
    playlistsRepo.create.mockResolvedValue({ id: 2, name: "chill", color: "1, 2, 3" });

    const result = await service.create("chill");

    expect(result).toEqual({ id: 2, name: "chill", color: "1, 2, 3", songs: [] });
    expect(playlistsRepo.create).toHaveBeenCalledWith({
      name: "chill",
      color: expect.stringMatching(/^\d+, \d+, \d+$/),
    });
  });

  it("throws ConflictError when playlist name already exists", async () => {
    playlistsRepo.findByName.mockResolvedValue({ id: 1, name: "chill" });

    await expect(service.create("chill")).rejects.toBeInstanceOf(ConflictError);
    expect(playlistsRepo.create).not.toHaveBeenCalled();
  });

  it("throws NotFoundError when playlist does not exist on addSong", async () => {
    playlistsRepo.findById.mockResolvedValue(null);

    await expect(service.addSong(999, 1)).rejects.toBeInstanceOf(NotFoundError);
  });

  it("throws NotFoundError when song does not exist on addSong", async () => {
    playlistsRepo.findById.mockResolvedValue({ id: 1, songs: [] });
    songsRepo.findById.mockResolvedValue(null);

    await expect(service.addSong(1, 999)).rejects.toBeInstanceOf(NotFoundError);
  });

  it("throws ConflictError when song already in playlist", async () => {
    playlistsRepo.findById.mockResolvedValue({ id: 1, songs: [] });
    songsRepo.findById.mockResolvedValue({ id: 1 });
    playlistsRepo.songInPlaylist.mockResolvedValue({ playlistId: 1, songId: 1 });

    await expect(service.addSong(1, 1)).rejects.toBeInstanceOf(ConflictError);
    expect(playlistsRepo.addSong).not.toHaveBeenCalled();
  });

  it("adds song successfully when valid", async () => {
    playlistsRepo.findById.mockResolvedValue({ id: 1, songs: [] });
    songsRepo.findById.mockResolvedValue({ id: 5 });
    playlistsRepo.songInPlaylist.mockResolvedValue(null);
    playlistsRepo.addSong.mockResolvedValue({ playlistId: 1, songId: 5 });

    await expect(service.addSong(1, 5)).resolves.toBeUndefined();
    expect(playlistsRepo.addSong).toHaveBeenCalledWith(1, 5);
  });
});