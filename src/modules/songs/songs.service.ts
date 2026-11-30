import { SongsRepository } from "./songs.repository";

type PrismaSong = {
  id: number;
  name: string;
  artist: string;
  youtube: string | null;
  spotify: string | null;
};

function toResponse(song: PrismaSong) {
  return {
    id: song.id,
    name: song.name,
    artist: song.artist,
    refs: {
      youtube: song.youtube ?? "",
      spotify: song.spotify ?? "",
    },
  };
}

export class SongsService {
  constructor(private readonly songsRepository: SongsRepository) {}

  async findAll(filters: { find_name?: string; find_artist?: string }) {
    const songs = await this.songsRepository.findAll(filters);
    return songs.map(toResponse);
  }
}