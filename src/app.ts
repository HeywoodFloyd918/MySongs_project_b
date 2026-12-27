import express from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import pinoHttp from "pino-http";
import { env } from "./config/env";
import { logger } from "./config/logger";
import { errorHandler, notFoundHandler } from "./shared/middleware/error-handler";
import { authRouter } from "./modules/auth/auth.routes";
import { songsRouter } from "./modules/songs/songs.routes";
import { playlistsRouter } from "./modules/playlists/playlists.routes";

export const app = express();

app.set("trust proxy", env.TRUST_PROXY);

app.use(helmet());
app.use(
  cors({
    origin: env.CORS_ORIGIN,
    credentials: true,
  })
);
app.use(express.json({ limit: "1mb" }));
app.use(cookieParser());

if (env.NODE_ENV !== "test") {
  app.use(
    pinoHttp({
      logger,
      // Токены и cookie не должны попадать в логи
      redact: {
        paths: ["req.headers.authorization", "req.headers.cookie", "res.headers[\"set-cookie\"]"],
        censor: "[REDACTED]",
      },
    })
  );
}

app.get("/health", (_req, res) => {
  res.json({ status: "ok" });
});

app.use("/api/auth", authRouter);
app.use("/api/songs", songsRouter);
app.use("/api/playlists", playlistsRouter);

app.use(notFoundHandler);
app.use(errorHandler);
