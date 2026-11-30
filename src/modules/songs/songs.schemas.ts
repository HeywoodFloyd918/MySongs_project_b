import { z } from "zod";

export const findSongsQuerySchema = z.object({
  query: z.object({
    find_name: z.string().min(1).optional(),
    find_artist: z.string().min(1).optional(),
  }),
});

export type FindSongsQuery = z.infer<typeof findSongsQuerySchema>["query"];