import { Request, Response } from "express";
import { SongsService } from "./songs.service";
import { asyncHandler } from "../../shared/utils/async-handler";

export class SongsController {
  constructor(private readonly songsService: SongsService) {}

  list = asyncHandler(async (req: Request, res: Response) => {
    const songs = await this.songsService.findAll({
      find_name: req.query.find_name as string | undefined,
      find_artist: req.query.find_artist as string | undefined,
    });
    res.json(songs);
  });
}