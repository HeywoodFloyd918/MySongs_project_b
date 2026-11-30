import { Router } from "express";
import { SongsController } from "./songs.controller";
import { SongsService } from "./songs.service";
import { SongsRepository } from "./songs.repository";
import { validate } from "../../shared/middleware/validate";
import { findSongsQuerySchema } from "./songs.schemas";

const repository = new SongsRepository();
const service = new SongsService(repository);
const controller = new SongsController(service);

export const songsRouter = Router();

songsRouter.get("/", validate(findSongsQuerySchema), controller.list);