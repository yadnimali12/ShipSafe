import assert from "node:assert/strict";
import test from "node:test";
import app from "../src/app.js";
import Incident from "../src/models/Incident.js";
import Release from "../src/models/Release.js";
import { startTestServer, withModelStubs } from "./helpers.js";

async function withServer(run) {
  const server = await startTestServer(app);

  try {
    await run(server.origin);
  } finally {
    await server.close();
  }
}

function countsFor(values) {
  return async (filter) => values.get(JSON.stringify(filter)) ?? 0;
}

test("GET /api/dashboard returns release and incident metrics", async () => {
  const releaseCounts = new Map([
    ["{}", 8],
    ['{"status":"DEPLOYED"}', 5],
    ['{"status":{"$ne":"DEPLOYED"}}', 3],
  ]);
  const incidentCounts = new Map([
    ['{"status":"Open"}', 4],
    ['{"severity":"Critical"}', 2],
    ['{"severity":"Low"}', 1],
    ['{"severity":"Medium"}', 3],
    ['{"severity":"High"}', 2],
  ]);

  await withModelStubs(Release, {
    countDocuments: countsFor(releaseCounts),
  }, () => withModelStubs(Incident, {
    countDocuments: countsFor(incidentCounts),
  }, () => withServer(async (origin) => {
    const response = await fetch(`${origin}/api/dashboard`);

    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), {
      totalReleases: 8,
      deployedReleases: 5,
      pendingReleases: 3,
      openIncidents: 4,
      criticalIncidents: 2,
      releaseSuccessRate: 62.5,
      incidentCountsBySeverity: { Low: 1, Medium: 3, High: 2, Critical: 2 },
    });
  })));
});

test("GET /api/dashboard reports zero metrics for empty collections", async () => {
  await withModelStubs(Release, {
    countDocuments: async () => 0,
  }, () => withModelStubs(Incident, {
    countDocuments: async () => 0,
  }, () => withServer(async (origin) => {
    const response = await fetch(`${origin}/api/dashboard`);

    assert.deepEqual(await response.json(), {
      totalReleases: 0,
      deployedReleases: 0,
      pendingReleases: 0,
      openIncidents: 0,
      criticalIncidents: 0,
      releaseSuccessRate: 0,
      incidentCountsBySeverity: { Low: 0, Medium: 0, High: 0, Critical: 0 },
    });
  })));
});
