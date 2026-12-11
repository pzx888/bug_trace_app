import { isSeverity, isStatus, type Severity, type Stage, type Status } from "./constants";
import type { Sql } from "./sql";

const TITLE_MAX = 120;
const TEXT_MAX = 5000;
const NOTE_MAX = 2000;

export type Actor = {
  sub: string;
  name: string;
  stage: Stage;
};

export type NewBug = {
  title: string;
  description: string;
  steps: string;
  severity: Severity;
};

export type BugError =
  | "title"
  | "description"
  | "steps"
  | "severity"
  | "status"
  | "note"
  | "empty_update"
  | "not_found";

export type BugSummary = {
  id: number;
  title: string;
  severity: Severity;
  status: Status;
  reporterName: string;
  createdAt: string;
  updatedAt: string;
};

export type BugEvent = {
  id: number;
  actorName: string;
  kind: "created" | "status_changed" | "comment";
  fromStatus: Status | null;
  toStatus: Status | null;
  body: string;
  createdAt: string;
};

export type BugDetail = BugSummary & {
  description: string;
  steps: string;
  events: BugEvent[];
};

export type StatusCounts = Record<Status, number>;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function characters(value: string): number {
  return Array.from(value).length;
}

function cleanText(value: unknown, optional: boolean): string | null {
  if (value === undefined || value === null) return optional ? "" : null;
  if (typeof value !== "string") return null;
  return value.replace(/\u0000/g, "").trim();
}

export function parseNewBug(input: unknown): { ok: true; value: NewBug } | { ok: false; error: BugError } {
  if (!isRecord(input)) return { ok: false, error: "title" };
  const title = cleanText(input.title, false);
  const description = cleanText(input.description, false);
  const steps = cleanText(input.steps, true);
  if (title === null || characters(title) === 0 || characters(title) > TITLE_MAX) {
    return { ok: false, error: "title" };
  }
  if (description === null || characters(description) === 0 || characters(description) > TEXT_MAX) {
    return { ok: false, error: "description" };
  }
  if (steps === null || characters(steps) > TEXT_MAX) return { ok: false, error: "steps" };
  if (typeof input.severity !== "string" || !isSeverity(input.severity)) {
    return { ok: false, error: "severity" };
  }
  return { ok: true, value: { title, description, steps, severity: input.severity } };
}

export function parseBugUpdate(
  input: unknown,
): { ok: true; value: { status: Status; note: string } } | { ok: false; error: BugError } {
  if (!isRecord(input)) return { ok: false, error: "status" };
  if (typeof input.status !== "string" || !isStatus(input.status)) return { ok: false, error: "status" };
  const note = cleanText(input.note, true);
  if (note === null || characters(note) > NOTE_MAX) return { ok: false, error: "note" };
  return { ok: true, value: { status: input.status, note } };
}

function escapeLike(value: string): string {
  return value.replace(/[\\%_]/g, (character) => `\\${character}`);
}

function asInt(value: unknown): number {
  const number = typeof value === "number" ? value : Number(value);
  return Number.isInteger(number) ? number : 0;
}

function asIso(value: unknown): string {
  const date = value instanceof Date ? value : new Date(typeof value === "string" || typeof value === "number" ? value : "");
  return Number.isNaN(date.getTime()) ? "" : date.toISOString();
}

function asSeverity(value: unknown): Severity {
  if (typeof value === "string" && isSeverity(value)) return value;
  throw new Error("invalid severity");
}

function asStatus(value: unknown): Status {
  if (typeof value === "string" && isStatus(value)) return value;
  throw new Error("invalid status");
}

function asOptionalStatus(value: unknown): Status | null {
  if (value === null || value === undefined || value === "") return null;
  return asStatus(value);
}

function asKind(value: unknown): BugEvent["kind"] {
  if (value === "created" || value === "status_changed" || value === "comment") return value;
  throw new Error("invalid event");
}

type SummaryRow = {
  id: unknown;
  title: unknown;
  severity: unknown;
  status: unknown;
  reporterName: unknown;
  createdAt: unknown;
  updatedAt: unknown;
};

function mapSummary(row: SummaryRow): BugSummary {
  return {
    id: asInt(row.id),
    title: String(row.title),
    severity: asSeverity(row.severity),
    status: asStatus(row.status),
    reporterName: String(row.reporterName),
    createdAt: asIso(row.createdAt),
    updatedAt: asIso(row.updatedAt),
  };
}

export async function createBug(query: Sql, actor: Actor, bug: NewBug): Promise<number> {
  const rows = await query<{ id: unknown }>(
    `insert into bugs (stage, title, description, steps, severity, status, reporter_sub, reporter_name)
     values ($1, $2, $3, $4, $5, 'open', $6, $7)
     returning id`,
    [actor.stage, bug.title, bug.description, bug.steps, bug.severity, actor.sub, actor.name],
  );
  const id = asInt(rows[0]?.id);
  if (id <= 0) throw new Error("insert failed");
  await query(
    `insert into bug_events (bug_id, actor_sub, actor_name, kind, to_status, body)
     values ($1, $2, $3, 'created', 'open', '')`,
    [id, actor.sub, actor.name],
  );
  return id;
}

export async function listBugs(
  query: Sql,
  stage: Stage,
  filter: { status: Status | null; query: string },
): Promise<BugSummary[]> {
  const text = filter.query.trim();
  const pattern = text === "" ? null : `%${escapeLike(text)}%`;
  const rows = await query<SummaryRow>(
    `select id, title, severity, status, reporter_name as "reporterName",
            created_at as "createdAt", updated_at as "updatedAt"
     from bugs
     where stage = $1
       and ($2::text is null or status = $2)
       and (
         $3::text is null
         or title ilike $3 escape '\\'
         or description ilike $3 escape '\\'
         or steps ilike $3 escape '\\'
       )
     order by updated_at desc, id desc
     limit 200`,
    [stage, filter.status, pattern],
  );
  return rows.map(mapSummary);
}

export async function statusCounts(query: Sql, stage: Stage): Promise<StatusCounts> {
  const rows = await query<{ status: unknown; count: unknown }>(
    "select status, count(*)::int as count from bugs where stage = $1 group by status",
    [stage],
  );
  const counts: StatusCounts = { open: 0, in_progress: 0, resolved: 0, closed: 0 };
  for (const row of rows) {
    if (typeof row.status === "string" && isStatus(row.status)) counts[row.status] = Number(row.count) || 0;
  }
  return counts;
}

export async function getBug(query: Sql, stage: Stage, id: number): Promise<BugDetail | null> {
  const rows = await query<SummaryRow & { description: unknown; steps: unknown }>(
    `select id, title, description, steps, severity, status, reporter_name as "reporterName",
            created_at as "createdAt", updated_at as "updatedAt"
     from bugs
     where id = $1 and stage = $2`,
    [id, stage],
  );
  const row = rows[0];
  if (!row) return null;
  const events = await query<{
    id: unknown;
    actorName: unknown;
    kind: unknown;
    fromStatus: unknown;
    toStatus: unknown;
    body: unknown;
    createdAt: unknown;
  }>(
    `select id, actor_name as "actorName", kind, from_status as "fromStatus",
            to_status as "toStatus", body, created_at as "createdAt"
     from bug_events
     where bug_id = $1
     order by id asc`,
    [id],
  );
  return {
    ...mapSummary(row),
    description: String(row.description),
    steps: String(row.steps),
    events: events.map((event) => ({
      id: asInt(event.id),
      actorName: String(event.actorName),
      kind: asKind(event.kind),
      fromStatus: asOptionalStatus(event.fromStatus),
      toStatus: asOptionalStatus(event.toStatus),
      body: String(event.body ?? ""),
      createdAt: asIso(event.createdAt),
    })),
  };
}

export async function updateBug(
  query: Sql,
  actor: Actor,
  id: number,
  update: { status: Status; note: string },
): Promise<{ ok: true } | { ok: false; error: BugError }> {
  const rows = await query<{ status: unknown }>("select status from bugs where id = $1 and stage = $2", [
    id,
    actor.stage,
  ]);
  const current = rows[0];
  if (!current) return { ok: false, error: "not_found" };
  const status = asStatus(current.status);
  const changed = status !== update.status;
  if (!changed && update.note === "") return { ok: false, error: "empty_update" };
  await query("update bugs set status = $1, updated_at = now() where id = $2 and stage = $3", [
    update.status,
    id,
    actor.stage,
  ]);
  await query(
    `insert into bug_events (bug_id, actor_sub, actor_name, kind, from_status, to_status, body)
     values ($1, $2, $3, $4, $5, $6, $7)`,
    [
      id,
      actor.sub,
      actor.name,
      changed ? "status_changed" : "comment",
      changed ? status : null,
      changed ? update.status : null,
      update.note,
    ],
  );
  return { ok: true };
}
