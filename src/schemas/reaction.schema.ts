import { z } from 'zod';

export const getReactionQuerySchema = z.object({
  lectureKey: z.string().trim().min(1).max(512),
  clientId: z.string().trim().max(128).optional(),
});

export const setReactionBodySchema = z.object({
  lectureKey: z.string().trim().min(1).max(512),
  reaction: z.enum(['like', 'dislike', 'none']),
  clientId: z.string().trim().max(128).optional(),
});

export type GetReactionQuery = z.infer<typeof getReactionQuerySchema>;
export type SetReactionBody = z.infer<typeof setReactionBodySchema>;
