import 'server-only';
import {
  getReactionSummary,
  setLectureReaction,
  ReactionSummary,
} from '@/server/repositories/reaction.repo';

export function resolveActorKey(userId?: string | null, clientId?: string | null): string | null {
  if (userId && userId.trim()) return `u:${userId.trim()}`;
  if (clientId && clientId.trim()) return `d:${clientId.trim().slice(0, 100)}`;
  return null;
}

export async function fetchReactionSummary(
  lectureKey: string,
  userId?: string | null,
  clientId?: string | null
): Promise<ReactionSummary> {
  const actorKey = resolveActorKey(userId, clientId);
  return getReactionSummary(lectureKey, actorKey);
}

export async function updateReaction(
  lectureKey: string,
  reaction: 'like' | 'dislike' | 'none',
  userId?: string | null,
  clientId?: string | null
): Promise<ReactionSummary> {
  const actorKey = resolveActorKey(userId, clientId);
  if (!actorKey) {
    throw new Error('Missing user or device identifier for reaction');
  }
  return setLectureReaction(lectureKey, actorKey, reaction);
}
