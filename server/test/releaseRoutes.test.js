import assert from "node:assert/strict";
import test from "node:test";
import app from "../src/app.js";
import Release from "../src/models/Release.js";
import { startTestServer, withModelStubs } from "./helpers.js";

const validId = "507f1f77bcf86cd799439011";

async function withServer(run) {
  const server = await startTestServer(app);

  try {
    await run(server.origin);
  } finally {
    await server.close();
  }
}

test("POST /api/releases rejects client-supplied lifecycle status", async () => {
  await withModelStubs(Release, {
    create: async () => assert.fail("Invalid release data must not be persisted"),
  }, () => withServer(async (origin) => {
    const response = await fetch(`${origin}/api/releases`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        version: "1.2.3",
        projectName: "ShipSafe",
        status: "DEPLOYED",
      }),
    });

    assert.equal(response.status, 400);
    assert.equal((await response.json()).error, "Invalid request data");
  }));
});

test("POST /api/releases accepts valid data and applies model defaults", async () => {
  const release = { _id: validId, version: "1.2.3", projectName: "ShipSafe", status: "DRAFT" };

  await withModelStubs(Release, {
    create: async (data) => {
      assert.deepEqual(data, { version: "1.2.3", projectName: "ShipSafe" });
      return release;
    },
  }, () => withServer(async (origin) => {
    const response = await fetch(`${origin}/api/releases`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ version: " 1.2.3 ", projectName: " ShipSafe " }),
    });

    assert.equal(response.status, 201);
    assert.deepEqual((await response.json()).release, release);
  }));
});

test("GET /api/releases filters and searches project name or version", async () => {
  const releases = [{ version: "2.0.0", projectName: "ShipSafe" }];
  let filter;

  await withModelStubs(Release, {
    find: (query) => {
      filter = query;
      return { sort: () => releases };
    },
  }, () => withServer(async (origin) => {
    const response = await fetch(
      `${origin}/api/releases?environment=production&status=READY&search=2.0.0`,
    );

    assert.equal(response.status, 200);
    assert.deepEqual((await response.json()).releases, releases);
    assert.equal(filter.environment, "production");
    assert.equal(filter.status, "READY");
    assert.equal(filter.$or[0].projectName.source, "2\\.0\\.0");
    assert.equal(filter.$or[1].version.source, "2\\.0\\.0");
  }));
});

test("GET and PATCH /api/releases/:id handle invalid IDs and missing records", async () => {
  await withModelStubs(Release, {
    findById: async () => null,
    findByIdAndUpdate: async () => null,
  }, () => withServer(async (origin) => {
    const invalid = await fetch(`${origin}/api/releases/not-an-id`);
    const missing = await fetch(`${origin}/api/releases/${validId}`);
    const missingUpdate = await fetch(`${origin}/api/releases/${validId}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ description: "Updated" }),
    });

    assert.equal(invalid.status, 400);
    assert.equal(missing.status, 404);
    assert.equal(missingUpdate.status, 404);
  }));
});

test("PATCH /api/releases/:id updates editable release fields", async () => {
  const release = { _id: validId, description: "Updated" };

  await withModelStubs(Release, {
    findByIdAndUpdate: async (id, update, options) => {
      assert.equal(id, validId);
      assert.deepEqual(update, { $set: { description: "Updated" } });
      assert.deepEqual(options, { new: true, runValidators: true });
      return release;
    },
  }, () => withServer(async (origin) => {
    const response = await fetch(`${origin}/api/releases/${validId}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ description: "Updated" }),
    });

    assert.equal(response.status, 200);
    assert.deepEqual((await response.json()).release, release);
  }));
});
