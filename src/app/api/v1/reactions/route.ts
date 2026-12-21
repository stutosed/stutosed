import { withApi } from '@/server/http/withApi';
import { ok } from '@/server/http/response';
import { getReactionQuerySchema, setReactionBodySchema } from '@/schemas/reaction.schema';
import { fetchReactionSummary, updateReaction } from '@/server/services/reaction.service';

export const dynamic = 'force-dynamic';

export const GET = withApi(
  async ({ query, user }) => {
    const summary = await fetchReactionSummary(query.lectureKey, user?.id, query.clientId);
    return ok(summary, 200, { 'Cache-Control': 'no-store' });
  },
  {
    querySchema: getReactionQuerySchema,
    requireAuth: false,
    rateLimit: { limit: 120, windowSeconds: 60 },
  }
);

export const POST = withApi(
  async ({ body, user }) => {
    const summary = await updateReaction(
      body.lectureKey,
      body.reaction,
      user?.id,
      body.clientId
    );
    return ok(summary, 200, { 'Cache-Control': 'no-store' });
  },
  {
    bodySchema: setReactionBodySchema,
    requireAuth: false,
    rateLimit: { limit: 60, windowSeconds: 60 },
  }
);
