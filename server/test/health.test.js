import assert from "node:assert/strict";
import test from "node:test";
import app from "../src/app.js";
import { startTestServer } from "./helpers.js";

test("GET /api/health responds without a database connection", async () => {
  const server = await startTestServer(app);

  try {
    const response = await fetch(`${server.origin}/api/health`);

    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { status: "ok" });
  } finally {
    await server.close();
  }
});
