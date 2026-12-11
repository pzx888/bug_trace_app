import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { PGlite } from "@electric-sql/pglite";
import { createBug, getBug, listBugs, parseBugUpdate, parseNewBug, statusCounts, updateBug, type Actor } from "../src/lib/bugs.ts";
import type { Sql } from "../src/lib/sql.ts";

const reporter: Actor = { sub: "user:1", name: "林晓", stage: "production" };
const otherStage: Actor = { sub: "user:2", name: "预览", stage: "preview" };

async function database() {
  const db = new PGlite();
  const migration = await readFile(new URL("../migrations/001_bugs.sql", import.meta.url), "utf8");
  await db.exec(migration);
  const sql: Sql = async (text, params = []) => (await db.query(text, params)).rows;
  return sql;
}

test("rejects a bug without a title or severity", () => {
  assert.equal(parseNewBug({ title: "  ", description: "打不开", severity: "high" }).ok, false);
  assert.equal(parseNewBug({ title: "登录失败", description: "点了没反应", severity: "urgent" }).ok, false);
  const parsed = parseNewBug({ title: "登录失败", description: "点了没反应", severity: "high" });
  assert.equal(parsed.ok, true);
});

test("stores a report and keeps preview data apart", async () => {
  const sql = await database();
  const id = await createBug(sql, reporter, {
    title: "Safari 无法提交",
    description: "点提交后页面停住",
    steps: "打开登录页",
    severity: "high",
  });
  await createBug(sql, otherStage, {
    title: "预览里的缺陷",
    description: "不该出现在正式列表",
    steps: "",
    severity: "low",
  });

  const bugs = await listBugs(sql, "production", { status: null, query: "" });
  assert.deepEqual(bugs.map((bug) => bug.title), ["Safari 无法提交"]);
  assert.equal(bugs[0]?.reporterName, "林晓");
  assert.equal(bugs[0]?.status, "open");

  const counts = await statusCounts(sql, "production");
  assert.equal(counts.open, 1);
  assert.equal(counts.in_progress, 0);

  const detail = await getBug(sql, "production", id);
  assert.equal(detail?.events[0]?.kind, "created");
  assert.equal(await getBug(sql, "preview", id), null);

  const found = await listBugs(sql, "production", { status: "open", query: "提交" });
  assert.equal(found.length, 1);
  const wildcard = await listBugs(sql, "production", { status: null, query: "%" });
  assert.equal(wildcard.length, 0);
});

test("records a status change and a note", async () => {
  const sql = await database();
  const id = await createBug(sql, reporter, {
    title: "导出为空",
    description: "报表没有行",
    steps: "",
    severity: "medium",
  });
  const empty = parseBugUpdate({ status: "open", note: "   " });
  assert.equal(empty.ok, true);
  if (!empty.ok) return;
  const rejected = await updateBug(sql, reporter, id, empty.value);
  assert.deepEqual(rejected, { ok: false, error: "empty_update" });

  const moved = await updateBug(sql, reporter, id, { status: "in_progress", note: "先看导出接口" });
  assert.deepEqual(moved, { ok: true });
  const commented = await updateBug(sql, reporter, id, { status: "in_progress", note: "接口返回了空数组" });
  assert.deepEqual(commented, { ok: true });

  const detail = await getBug(sql, "production", id);
  assert.equal(detail?.status, "in_progress");
  assert.deepEqual(
    detail?.events.map((event) => event.kind),
    ["created", "status_changed", "comment"],
  );
  assert.equal(detail?.events[1]?.body, "先看导出接口");
  assert.equal((await statusCounts(sql, "production")).in_progress, 1);

  const missing = await updateBug(sql, otherStage, id, { status: "closed", note: "" });
  assert.deepEqual(missing, { ok: false, error: "not_found" });
  assert.equal((await getBug(sql, "production", id))?.status, "in_progress");
});
