import { Router } from "express";
import { Role } from "@prisma/client";
import { PlaylistsController } from "./playlists.controller";
import { PlaylistsService } from "./playlists.service";
import { PlaylistsRepository } from "./playlists.repository";
import { SongsRepository } from "../songs/songs.repository";
import { validate } from "../../shared/middleware/validate";
import { authenticate, authorize } from "../../shared/middleware/auth";
import {
  addSongSchema,
  createPlaylistSchema,
  playlistIdParamSchema,
  removeSongSchema,
  updatePlaylistSchema,
} from "./playlists.schemas";

const playlistsRepo = new PlaylistsRepository();
const songsRepo = new SongsRepository();
const service = new PlaylistsService(playlistsRepo, songsRepo);
const controller = new PlaylistsController(service);

export const playlistsRouter = Router();

// Все эндпоинты требуют аутентификации
playlistsRouter.use(authenticate);

// Admin-only: все плейлисты всех пользователей
playlistsRouter.get("/admin/all", authorize(Role.ADMIN), controller.listAllForAdmin);

// CRUD
playlistsRouter.get("/", controller.list);
playlistsRouter.get("/:id", validate(playlistIdParamSchema), controller.getById);
playlistsRouter.post("/", validate(createPlaylistSchema), controller.create);
playlistsRouter.patch("/:id", validate(updatePlaylistSchema), controller.update);
playlistsRouter.delete("/:id", validate(playlistIdParamSchema), controller.delete);

// Управление песнями в плейлисте
playlistsRouter.post("/:id/songs", validate(addSongSchema), controller.addSong);
playlistsRouter.delete("/:id/songs/:songId", validate(removeSongSchema), controller.removeSong);