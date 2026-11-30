import { Request, Response } from "express";
import { PlaylistsService } from "./playlists.service";
import { asyncHandler } from "../../shared/utils/async-handler";

export class PlaylistsController {
  constructor(private readonly service: PlaylistsService) {}

  list = asyncHandler(async (req: Request, res: Response) => {
    const playlists = await this.service.findAll(req.user!.id, req.user!.role);
    res.json(playlists);
  });

  listAllForAdmin = asyncHandler(async (_req: Request, res: Response) => {
    const playlists = await this.service.findAllForAdmin();
    res.json(playlists);
  });

  getById = asyncHandler(async (req: Request, res: Response) => {
    const id = Number(req.params.id);
    const playlist = await this.service.findById(id, req.user!.id, req.user!.role);
    res.json(playlist);
  });

  create = asyncHandler(async (req: Request, res: Response) => {
    const { name } = req.body as { name: string };
    const playlist = await this.service.create(name, req.user!.id);
    res.status(201).json({ result: "success", playlist });
  });

  update = asyncHandler(async (req: Request, res: Response) => {
    const id = Number(req.params.id);
    const result = await this.service.update(id, req.user!.id, req.user!.role, req.body);
    res.json(result);
  });

  delete = asyncHandler(async (req: Request, res: Response) => {
    const id = Number(req.params.id);
    const result = await this.service.delete(id, req.user!.id, req.user!.role);
    res.json(result);
  });

  addSong = asyncHandler(async (req: Request, res: Response) => {
    const playlistId = Number(req.params.id);
    const { songId } = req.body as { songId: number };
    const result = await this.service.addSong(
      playlistId,
      songId,
      req.user!.id,
      req.user!.role
    );
    res.json(result);
  });

  removeSong = asyncHandler(async (req: Request, res: Response) => {
    const playlistId = Number(req.params.id);
    const songId = Number(req.params.songId);
    const result = await this.service.removeSong(
      playlistId,
      songId,
      req.user!.id,
      req.user!.role
    );
    res.json(result);
  });
}