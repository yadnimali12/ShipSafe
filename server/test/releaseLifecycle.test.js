import assert from "node:assert/strict";
import test from "node:test";
import app from "../src/app.js";
import Release from "../src/models/Release.js";
import { startTestServer, withModelStubs } from "./helpers.js";

const validId = "507f1f77bcf86cd799439011";
const allChecks = {
  codeReview: true,
  automatedTests: true,
  databaseBackup: true,
  environmentConfig: true,
  rollbackPlan: true,
};

function createRelease(overrides = {}) {
  return {
    _id: validId,
    status: "DRAFT",
    readinessChecks: {
      codeReview: false,
      automatedTests: false,
      databaseBackup: false,
      environmentConfig: false,
      rollbackPlan: false,
    },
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

test("PATCH /api/releases/:id/readiness makes a release READY only when every check passes", async () => {
  const release = createRelease();
  let saves = 0;
  release.save = async () => { saves += 1; };

  await withModelStubs(Release, {
    findById: async () => release,
  }, () => withServer(async (origin) => {
    const partial = await fetch(`${origin}/api/releases/${validId}/readiness`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ readinessChecks: { codeReview: true } }),
    });
    assert.equal(partial.status, 200);
    assert.equal(release.status, "DRAFT");

    const complete = await fetch(`${origin}/api/releases/${validId}/readiness`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ readinessChecks: allChecks }),
    });

    assert.equal(complete.status, 200);
    assert.equal(release.status, "READY");

    const regressed = await fetch(`${origin}/api/releases/${validId}/readiness`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ readinessChecks: { automatedTests: false } }),
    });

    assert.equal(regressed.status, 200);
    assert.equal(release.status, "DRAFT");
    assert.equal(saves, 3);
  }));
});

test("Readiness endpoint rejects client-supplied lifecycle status and unknown checks", async () => {
  await withModelStubs(Release, {
    findById: async () => assert.fail("Invalid readiness data must not be persisted"),
  }, () => withServer(async (origin) => {
    const response = await fetch(`${origin}/api/releases/${validId}/readiness`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        status: "READY",
        readinessChecks: { codeReview: true, extraCheck: true },
      }),
    });

    assert.equal(response.status, 400);

    const empty = await fetch(`${origin}/api/releases/${validId}/readiness`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ readinessChecks: {} }),
    });
    const nonBoolean = await fetch(`${origin}/api/releases/${validId}/readiness`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ readinessChecks: { codeReview: "true" } }),
    });

    assert.equal(empty.status, 400);
    assert.equal(nonBoolean.status, 400);
  }));
});

test("POST /api/releases/:id/deploy blocks unready releases", async () => {
  const release = createRelease();

  await withModelStubs(Release, {
    findById: async () => release,
  }, () => withServer(async (origin) => {
    const response = await fetch(`${origin}/api/releases/${validId}/deploy`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ deploymentNotes: "Should not deploy" }),
    });

    assert.equal(response.status, 409);
    assert.equal(release.status, "DRAFT");
  }));
});

test("POST /api/releases/:id/deploy rejects READY releases with an incomplete check", async () => {
  const release = createRelease({
    status: "READY",
    readinessChecks: { ...allChecks, rollbackPlan: false },
  });
  let saved = false;
  release.save = async () => { saved = true; };

  await withModelStubs(Release, {
    findById: async () => release,
  }, () => withServer(async (origin) => {
    const response = await fetch(`${origin}/api/releases/${validId}/deploy`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ deploymentNotes: "Must not deploy" }),
    });

    assert.equal(response.status, 409);
    assert.equal(release.status, "READY");
    assert.equal(saved, false);
  }));
});

test("POST /api/releases/:id/deploy records notes and deployedAt", async () => {
  const release = createRelease({ status: "READY", readinessChecks: { ...allChecks } });
  let saved = false;
  release.save = async () => { saved = true; };

  await withModelStubs(Release, {
    findById: async () => release,
  }, () => withServer(async (origin) => {
    const response = await fetch(`${origin}/api/releases/${validId}/deploy`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ deploymentNotes: "Release approved" }),
    });
    const result = await response.json();

    assert.equal(response.status, 200);
    assert.equal(result.release.status, "DEPLOYED");
    assert.equal(result.release.deploymentNotes, "Release approved");
    assert.ok(result.release.deployedAt);
    assert.equal(Number.isNaN(Date.parse(result.release.deployedAt)), false);
    assert.equal(saved, true);
  }));
});

test("PATCH /api/releases/:id/readiness rejects changes after deployment", async () => {
  const release = createRelease({ status: "DEPLOYED" });
  let saved = false;
  release.save = async () => { saved = true; };

  await withModelStubs(Release, {
    findById: async () => release,
  }, () => withServer(async (origin) => {
    const response = await fetch(`${origin}/api/releases/${validId}/readiness`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ readinessChecks: { codeReview: true } }),
    });

    assert.equal(response.status, 409);
    assert.equal(release.readinessChecks.codeReview, false);
    assert.equal(saved, false);
  }));
});
