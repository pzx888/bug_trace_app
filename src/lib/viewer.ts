import { headers } from "next/headers";
import { getIdentity, requireIdentity } from "../../cursor/identity.js";
import type { Actor } from "./bugs";
import type { Stage } from "./constants";
import { displayName } from "./labels";
import { withNoStore } from "./guard";

type IdentityResult = {
  verified?: boolean;
  reason?: string;
  sub?: string;
  email?: string;
  name?: string;
  kind?: string;
  stage?: string;
};

function stageOf(value: string | undefined): Stage {
  return value === "preview" ? "preview" : "production";
}

function actorFrom(identity: IdentityResult): Actor | null {
  if (identity.verified !== true || typeof identity.sub !== "string" || identity.sub === "") return null;
  if (identity.sub.length > 500) return null;
  return {
    sub: identity.sub,
    name: displayName({
      name: identity.name ?? "",
      email: identity.email ?? "",
      kind: identity.kind === "key" ? "key" : "person",
    }),
    stage: stageOf(identity.stage),
  };
}

export async function currentActor(): Promise<{ actor: Actor } | { actor: null; reason: string }> {
  const identity = (await getIdentity(await headers())) as IdentityResult;
  const actor = actorFrom(identity);
  if (!actor) return { actor: null, reason: identity.reason ?? "missing_header" };
  return { actor };
}

export async function actorFromRequest(request: Request): Promise<Actor | Response> {
  const identity = (await requireIdentity(request)) as IdentityResult | Response;
  if (identity instanceof Response) return withNoStore(identity);
  const actor = actorFrom(identity);
  if (!actor) {
    return withNoStore(
      Response.json({ error: "unauthorized" }, { status: 401, headers: { "content-type": "application/json" } }),
    );
  }
  return actor;
}
