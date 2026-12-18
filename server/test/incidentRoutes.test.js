import assert from "node:assert/strict";
import test from "node:test";
import app from "../src/app.js";
import Incident from "../src/models/Incident.js";
import { startTestServer, withModelStubs } from "./helpers.js";

const validId = "507f1f77bcf86cd799439011";

function createIncident(overrides = {}) {
  return {
    _id: validId,
    title: "Elevated latency",
    service: "api",
    severity: "High",
    status: "Open",
    rootCause: "",
    resolution: "",
    resolvedAt: null,
    async save() {},
    ...overrides,
  };
}

async function withServer(run) {
  const server = await startTestServer(app);

  try {
    await run(server.origin);
  } finally {
    await server.close();
  }
}

test("POST /api/incidents creates incidents and validates input", async () => {
  const created = {
    _id: validId,
    title: "Elevated latency",
    service: "api",
    severity: "High",
    status: "Open",
  };

  await withModelStubs(Incident, {
    create: async (data) => {
      assert.deepEqual(data, {
        title: "Elevated latency",
        service: "api",
        severity: "High",
      });
      return created;
    },
  }, () => withServer(async (origin) => {
    const response = await fetch(`${origin}/api/incidents`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        title: " Elevated latency ",
        service: " api ",
        severity: "High",
      }),
    });

    assert.equal(response.status, 201);
    assert.deepEqual((await response.json()).incident, created);

    const invalid = await fetch(`${origin}/api/incidents`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ title: "Failure", service: "api", severity: "Urgent" }),
    });
    assert.equal(invalid.status, 400);
  }));
});

test("POST /api/incidents requires resolution when creating a resolved incident", async () => {
  await withModelStubs(Incident, {
    create: async () => assert.fail("Unresolved incident must not be persisted as Resolved"),
  }, () => withServer(async (origin) => {
    const response = await fetch(`${origin}/api/incidents`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        title: "Outage",
        service: "api",
        severity: "Critical",
        status: "Resolved",
      }),
    });

    assert.equal(response.status, 400);
    assert.match((await response.json()).error, /Resolution is required/);
  }));
});

test("GET /api/incidents filters by severity and status", async () => {
  const incidents = [createIncident()];
  let filter;
  let sort;

  await withModelStubs(Incident, {
    find: (query) => {
      filter = query;
      return { sort: (sorting) => {
        sort = sorting;
        return incidents;
      } };
    },
  }, () => withServer(async (origin) => {
    const response = await fetch(`${origin}/api/incidents?severity=Critical&status=Open`);

    assert.equal(response.status, 200);
    const result = await response.json();
    assert.equal(result.incidents.length, 1);
    assert.equal(result.incidents[0].title, incidents[0].title);
    assert.deepEqual(filter, { severity: "Critical", status: "Open" });
    assert.deepEqual(sort, { reportedAt: -1 });
  }));
});

test("GET and PATCH /api/incidents/:id handle invalid IDs and missing incidents", async () => {
  await withModelStubs(Incident, {
    findById: async () => null,
  }, () => withServer(async (origin) => {
    const invalid = await fetch(`${origin}/api/incidents/not-an-id`);
    const missing = await fetch(`${origin}/api/incidents/${validId}`);
    const missingUpdate = await fetch(`${origin}/api/incidents/${validId}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ status: "Investigating" }),
    });

    assert.equal(invalid.status, 400);
    assert.equal(missing.status, 404);
    assert.equal(missingUpdate.status, 404);
  }));
});

test("PATCH /api/incidents/:id requires resolution and maintains resolvedAt", async () => {
  const incident = createIncident();
  let saves = 0;
  incident.save = async () => { saves += 1; };

  await withModelStubs(Incident, {
    findById: async () => incident,
  }, () => withServer(async (origin) => {
    const rejected = await fetch(`${origin}/api/incidents/${validId}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ status: "Resolved" }),
    });
    assert.equal(rejected.status, 400);
    assert.equal(incident.status, "Open");
    const resolved = await fetch(`${origin}/api/incidents/${validId}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ status: "Resolved", resolution: "Restarted service" }),
    });
    const result = await resolved.json();
    assert.equal(resolved.status, 200);
    assert.equal(result.incident.status, "Resolved");
    const resolvedAt = result.incident.resolvedAt;
    assert.ok(resolvedAt);

    const reopened = await fetch(`${origin}/api/incidents/${validId}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ status: "Investigating" }),
    });
    assert.equal(reopened.status, 200);
    assert.equal(incident.resolvedAt, null);
    assert.equal(saves, 2);
  }));
});

test("PATCH /api/incidents/:id does not accept a client resolvedAt", async () => {
  const incident = createIncident();

  await withModelStubs(Incident, {
    findById: async () => assert.fail("Invalid update must not load a record"),
  }, () => withServer(async (origin) => {
    const response = await fetch(`${origin}/api/incidents/${validId}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ resolvedAt: "2025-01-01T00:00:00.000Z" }),
    });

    assert.equal(response.status, 400);
    assert.equal(incident.resolvedAt, null);
  }));
});
