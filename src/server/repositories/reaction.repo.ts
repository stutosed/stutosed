import 'server-only';
import { turso } from '@/server/db/turso';

export type ReactionValue = 'like' | 'dislike' | null;

export interface ReactionSummary {
  likes: number;
  dislikes: number;
  userReaction: ReactionValue;
}

let tableEnsured = false;

async function ensureReactionsTable(): Promise<void> {
  if (tableEnsured) return;
  await turso.execute(`
    CREATE TABLE IF NOT EXISTS lecture_reactions (
      lecture_key TEXT NOT NULL,
      actor_key TEXT NOT NULL,
      reaction TEXT NOT NULL CHECK(reaction IN ('like', 'dislike')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      PRIMARY KEY (lecture_key, actor_key)
    )
  `);
  await turso.execute(`
    CREATE INDEX IF NOT EXISTS idx_lecture_reactions_key
    ON lecture_reactions (lecture_key)
  `);
  tableEnsured = true;
}

export async function getReactionSummary(
  lectureKey: string,
  actorKey?: string | null
): Promise<ReactionSummary> {
  await ensureReactionsTable();

  const countsRes = await turso.execute({
    sql: `SELECT
            SUM(CASE WHEN reaction = 'like' THEN 1 ELSE 0 END) AS likes,
            SUM(CASE WHEN reaction = 'dislike' THEN 1 ELSE 0 END) AS dislikes
          FROM lecture_reactions
          WHERE lecture_key = ?`,
    args: [lectureKey],
  });

  const row = countsRes.rows[0] as { likes?: number | null; dislikes?: number | null } | undefined;
  const likes = Number(row?.likes || 0);
  const dislikes = Number(row?.dislikes || 0);

  let userReaction: ReactionValue = null;
  if (actorKey) {
    const mineRes = await turso.execute({
      sql: `SELECT reaction FROM lecture_reactions WHERE lecture_key = ? AND actor_key = ? LIMIT 1`,
      args: [lectureKey, actorKey],
    });
    const r = mineRes.rows[0]?.reaction;
    if (r === 'like' || r === 'dislike') {
      userReaction = r;
    }
  }

  return { likes, dislikes, userReaction };
}

export async function setLectureReaction(
  lectureKey: string,
  actorKey: string,
  reaction: 'like' | 'dislike' | 'none'
): Promise<ReactionSummary> {
  await ensureReactionsTable();

  if (reaction === 'none') {
    await turso.execute({
      sql: `DELETE FROM lecture_reactions WHERE lecture_key = ? AND actor_key = ?`,
      args: [lectureKey, actorKey],
    });
  } else {
    await turso.execute({
      sql: `INSERT INTO lecture_reactions (lecture_key, actor_key, reaction, updated_at)
            VALUES (?, ?, ?, datetime('now'))
            ON CONFLICT(lecture_key, actor_key) DO UPDATE SET
              reaction = excluded.reaction,
              updated_at = datetime('now')`,
      args: [lectureKey, actorKey, reaction],
    });
  }

  return getReactionSummary(lectureKey, actorKey);
}
