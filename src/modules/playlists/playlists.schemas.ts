import { z } from "zod";

export const createPlaylistSchema = z.object({
  body: z.object({
    name: z.string().min(1).max(100),
  }),
});

export const updatePlaylistSchema = z.object({
  params: z.object({ id: z.coerce.number().int().positive() }),
  body: z
    .object({
      name: z.string().min(1).max(100).optional(),
      color: z
        .string()
        .regex(/^\d{1,3}, \d{1,3}, \d{1,3}$/, "Color must be 'r, g, b'")
        .optional(),
    })
    .refine((d) => Object.keys(d).length > 0, "At least one field required"),
});

export const playlistIdParamSchema = z.object({
  params: z.object({ id: z.coerce.number().int().positive() }),
});

export const addSongSchema = z.object({
  params: z.object({ id: z.coerce.number().int().positive() }),
  body: z.object({
    songId: z.coerce.number().int().positive(),
  }),
});

export const removeSongSchema = z.object({
  params: z.object({
    id: z.coerce.number().int().positive(),
    songId: z.coerce.number().int().positive(),
  }),
});