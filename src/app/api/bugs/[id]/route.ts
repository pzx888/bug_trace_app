import { parseBugUpdate, updateBug } from "../../../../lib/bugs";
import { withTransaction } from "../../../../lib/db";
import { json, readJson, rejectCrossSite } from "../../../../lib/guard";
import { actorFromRequest } from "../../../../lib/viewer";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const blocked = rejectCrossSite(request);
  if (blocked) return blocked;
  const actor = await actorFromRequest(request);
  if (actor instanceof Response) return actor;
  const { id: rawId } = await context.params;
  const id = Number(rawId);
  if (!Number.isInteger(id) || id <= 0) return json({ error: "not_found" }, 404);
  const body = await readJson(request);
  if (!body.ok) return json({ error: body.error }, 400);
  const parsed = parseBugUpdate(body.value);
  if (!parsed.ok) return json({ error: parsed.error }, 400);
  try {
    const result = await withTransaction((query) => updateBug(query, actor, id, parsed.value));
    if (!result.ok) return json({ error: result.error }, result.error === "not_found" ? 404 : 400);
    return json({ ok: true });
  } catch {
    return json({ error: "save_failed" }, 500);
  }
}
