import assert from "node:assert/strict";
import test from "node:test";
import { rejectCrossSite } from "../src/lib/guard.ts";

test("allows same-origin writes and refuses cross-site writes", () => {
  assert.equal(rejectCrossSite(new Request("http://localhost/api/bugs", { headers: { "sec-fetch-site": "same-origin" } })), null);
  assert.equal(rejectCrossSite(new Request("http://localhost/api/bugs", { headers: { origin: "http://localhost" } })), null);
  const blocked = rejectCrossSite(new Request("http://localhost/api/bugs", { headers: { "sec-fetch-site": "cross-site" } }));
  assert.equal(blocked?.status, 403);
  const missing = rejectCrossSite(new Request("http://localhost/api/bugs"));
  assert.equal(missing?.status, 403);
});
