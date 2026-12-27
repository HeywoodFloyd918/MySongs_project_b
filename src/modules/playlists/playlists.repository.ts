import { prisma } from "../../infrastructure/database/prisma";

const playlistInclude = {
  songs: { include: { song: true }, orderBy: { addedAt: "asc" } },
} as const;

export class PlaylistsRepository {
  async findAll(ownerId?: number) {
    return prisma.playlist.findMany({
      where: ownerId !== undefined ? { ownerId } : undefined,
      include: playlistInclude,
      orderBy: { id: "asc" },
    });
  }

  async findById(id: number) {
    return prisma.playlist.findUnique({
      where: { id },
      include: playlistInclude,
    });
  }

  async findByNameAndOwner(name: string, ownerId: number) {
    return prisma.playlist.findUnique({
      where: { name_ownerId: { name, ownerId } },
    });
  }

  async create(data: { name: string; color: string; ownerId: number }) {
    return prisma.playlist.create({ data });
  }

  async update(id: number, data: { name?: string; color?: string }) {
    return prisma.playlist.update({ where: { id }, data });
  }

  async delete(id: number) {
    return prisma.playlist.delete({ where: { id } });
  }

  async addSong(playlistId: number, songId: number) {
    return prisma.playlistSong.create({ data: { playlistId, songId } });
  }

  async removeSong(playlistId: number, songId: number) {
    return prisma.playlistSong.delete({
      where: { playlistId_songId: { playlistId, songId } },
    });
  }

  async songInPlaylist(playlistId: number, songId: number) {
    return prisma.playlistSong.findUnique({
      where: { playlistId_songId: { playlistId, songId } },
    });
  }
}