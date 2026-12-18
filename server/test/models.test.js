import assert from "node:assert/strict";
import test from "node:test";
import Incident from "../src/models/Incident.js";
import Release from "../src/models/Release.js";

test("Release applies readiness and status defaults and enables timestamps", () => {
  const release = new Release({ version: "1.0.0", projectName: "ShipSafe" });

  assert.equal(release.environment, "development");
  assert.equal(release.status, "DRAFT");
  assert.deepEqual(release.readinessChecks.toObject(), {
    codeReview: false,
    automatedTests: false,
    databaseBackup: false,
    environmentConfig: false,
    rollbackPlan: false,
  });
  assert.equal(release.deployedAt, null);
  assert.equal(Release.schema.options.timestamps, true);
  assert.equal(release.validateSync(), undefined);
});

test("Release rejects unsupported enum values", () => {
  const release = new Release({
    version: "1.0.0",
    projectName: "ShipSafe",
    environment: "preview",
    status: "PENDING",
  });

  const error = release.validateSync();

  assert.ok(error);
  assert.ok(error.errors.environment);
  assert.ok(error.errors.status);
});

test("Incident applies its status and report-time defaults", () => {
  const incident = new Incident({
    title: "Elevated latency",
    service: "api",
    severity: "High",
  });

  assert.equal(incident.status, "Open");
  assert.ok(incident.reportedAt instanceof Date);
  assert.equal(incident.resolvedAt, null);
  assert.equal(incident.validateSync(), undefined);
});

test("Incident rejects unsupported severity and status values", () => {
  const incident = new Incident({
    title: "Elevated latency",
    service: "api",
    severity: "Urgent",
    status: "Closed",
  });

  const error = incident.validateSync();

  assert.ok(error);
  assert.ok(error.errors.severity);
  assert.ok(error.errors.status);
});
