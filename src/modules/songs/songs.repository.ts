import { Prisma } from "@prisma/client";
import { prisma } from "../../infrastructure/database/prisma";

export class SongsRepository {
  async findAll(filters: { find_name?: string; find_artist?: string }) {
    const where: Prisma.SongWhereInput = {};

    if (filters.find_name) {
      where.name = { contains: filters.find_name, mode: "insensitive" };
    }
    if (filters.find_artist) {
      where.artist = { contains: filters.find_artist, mode: "insensitive" };
    }

    return prisma.song.findMany({ where, orderBy: { id: "asc" } });
  }

  async findById(id: number) {
    return prisma.song.findUnique({ where: { id } });
  }
}