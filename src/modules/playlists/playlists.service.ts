import { Prisma, Role } from "@prisma/client";
import { PlaylistsRepository } from "./playlists.repository";
import { SongsRepository } from "../songs/songs.repository";
import { ConflictError, NotFoundError } from "../../shared/errors/AppError";
import { getRandomRGB } from "../../shared/utils/color";

type PlaylistWithSongs = Prisma.PlaylistGetPayload<{
  include: { songs: { include: { song: true } } };
}>;

export class PlaylistsService {
  constructor(
    private readonly playlistsRepository: PlaylistsRepository,
    private readonly songsRepository: SongsRepository
  ) {}

  private toResponse(p: PlaylistWithSongs) {
    return {
      id: p.id,
      name: p.name,
      color: p.color,
      ownerId: p.ownerId,
      songs: p.songs.map((ps) => ({
        id: ps.song.id,
        name: ps.song.name,
        artist: ps.song.artist,
        refs: {
          youtube: ps.song.youtube ?? "",
          spotify: ps.song.spotify ?? "",
        },
      })),
    };
  }

  private canAccess(playlistOwnerId: number, userId: number, role: Role): boolean {
    return role === Role.ADMIN || playlistOwnerId === userId;
  }

  async findAll(userId: number, role: Role) {
    const ownerFilter = role === Role.ADMIN ? undefined : userId;
    const playlists = await this.playlistsRepository.findAll(ownerFilter);
    return playlists.map((p) => this.toResponse(p));
  }

  async findAllForAdmin() {
    const playlists = await this.playlistsRepository.findAll();
    return playlists.map((p) => this.toResponse(p));
  }

  async findById(id: number, userId: number, role: Role) {
    const playlist = await this.playlistsRepository.findById(id);
    // Чужой плейлист → 404, чтобы не раскрывать существование
    if (!playlist || !this.canAccess(playlist.ownerId, userId, role)) {
      throw new NotFoundError(`Playlist with id ${id} not found`);
    }
    return this.toResponse(playlist);
  }

  async create(name: string, ownerId: number) {
    const existing = await this.playlistsRepository.findByNameAndOwner(name, ownerId);
    if (existing) {
      throw new ConflictError(`Playlist with name "${name}" already exists`);
    }
    const created = await this.playlistsRepository.create({
      name,
      color: getRandomRGB(),
      ownerId,
    });
    return {
      id: created.id,
      name: created.name,
      color: created.color,
      ownerId: created.ownerId,
      songs: [],
    };
  }

  async update(
    id: number,
    userId: number,
    role: Role,
    data: { name?: string; color?: string }
  ) {
    const playlist = await this.playlistsRepository.findById(id);
    if (!playlist || !this.canAccess(playlist.ownerId, userId, role)) {
      throw new NotFoundError(`Playlist with id ${id} not found`);
    }

    if (data.name && data.name !== playlist.name) {
      const collision = await this.playlistsRepository.findByNameAndOwner(
        data.name,
        playlist.ownerId
      );
      if (collision) {
        throw new ConflictError(`Playlist with name "${data.name}" already exists`);
      }
    }

    await this.playlistsRepository.update(id, data);
    return { result: "success" };
  }

  async delete(id: number, userId: number, role: Role) {
    const playlist = await this.playlistsRepository.findById(id);
    if (!playlist || !this.canAccess(playlist.ownerId, userId, role)) {
      throw new NotFoundError(`Playlist with id ${id} not found`);
    }
    await this.playlistsRepository.delete(id);
    return { result: "success" };
  }

  async addSong(playlistId: number, songId: number, userId: number, role: Role) {
    const playlist = await this.playlistsRepository.findById(playlistId);
    if (!playlist || !this.canAccess(playlist.ownerId, userId, role)) {
      throw new NotFoundError(`Playlist with id ${playlistId} not found`);
    }

    const song = await this.songsRepository.findById(songId);
    if (!song) throw new NotFoundError(`Song with id ${songId} not found`);

    const alreadyAdded = await this.playlistsRepository.songInPlaylist(playlistId, songId);
    if (alreadyAdded) throw new ConflictError("Song already in playlist");

    await this.playlistsRepository.addSong(playlistId, songId);
    return { result: "success" };
  }

  async removeSong(playlistId: number, songId: number, userId: number, role: Role) {
    const playlist = await this.playlistsRepository.findById(playlistId);
    if (!playlist || !this.canAccess(playlist.ownerId, userId, role)) {
      throw new NotFoundError(`Playlist with id ${playlistId} not found`);
    }

    const existing = await this.playlistsRepository.songInPlaylist(playlistId, songId);
    if (!existing) throw new NotFoundError("Song not in playlist");

    await this.playlistsRepository.removeSong(playlistId, songId);
    return { result: "success" };
  }
}