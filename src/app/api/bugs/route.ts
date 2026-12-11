import { createBug, parseNewBug } from "../../../lib/bugs";
import { withTransaction } from "../../../lib/db";
import { json, readJson, rejectCrossSite } from "../../../lib/guard";
import { actorFromRequest } from "../../../lib/viewer";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const blocked = rejectCrossSite(request);
  if (blocked) return blocked;
  const actor = await actorFromRequest(request);
  if (actor instanceof Response) return actor;
  const body = await readJson(request);
  if (!body.ok) return json({ error: body.error }, 400);
  const parsed = parseNewBug(body.value);
  if (!parsed.ok) return json({ error: parsed.error }, 400);
  try {
    const id = await withTransaction((query) => createBug(query, actor, parsed.value));
    return json({ id }, 201);
  } catch {
    return json({ error: "save_failed" }, 500);
  }
}
