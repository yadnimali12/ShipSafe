import assert from "node:assert/strict";
import test from "node:test";
import errorHandler from "../src/middleware/errorHandler.js";
import ApiError from "../src/middleware/apiError.js";
import validateRequest from "../src/middleware/validateRequest.js";
import { incidentSchema } from "../src/validators/incident.js";
import { releaseSchema } from "../src/validators/release.js";

function createResponse() {
  return {
    statusCode: 200,
    body: undefined,
    status(statusCode) {
      this.statusCode = statusCode;
      return this;
    },
    json(body) {
      this.body = body;
      return this;
    },
  };
}

function runValidation(schema, body) {
  const req = { body };
  let error;
  let continued = false;

  validateRequest(schema)(req, {}, (nextError) => {
    error = nextError;
    continued = !nextError;
  });

  return { req, error, continued };
}

test("release and incident schemas accept valid input and strip whitespace", () => {
  const release = runValidation(releaseSchema, {
    version: " 1.0.0 ",
    projectName: " ShipSafe ",
  });
  const incident = runValidation(incidentSchema, {
    title: " Elevated latency ",
    service: " api ",
    severity: "High",
  });

  assert.equal(release.error, undefined);
  assert.equal(release.continued, true);
  assert.equal(release.req.body.version, "1.0.0");
  assert.equal(incident.error, undefined);
  assert.equal(incident.continued, true);
  assert.equal(incident.req.body.service, "api");
});

test("request validation rejects invalid enum values and reports a 400 response", () => {
  const { error } = runValidation(releaseSchema, {
    version: "1.0.0",
    projectName: "ShipSafe",
    environment: "preview",
  });
  const response = createResponse();

  assert.ok(error);
  errorHandler(error, {}, response, assert.fail);
  assert.equal(response.statusCode, 400);
  assert.equal(response.body.error, "Invalid request data");
  assert.ok(response.body.details.some(({ path }) => path === "environment"));
});

test("centralized error handling does not expose unexpected error details", () => {
  const response = createResponse();
  const originalError = console.error;
  console.error = () => {};

  try {
    errorHandler(new Error("private diagnostic"), {}, response, assert.fail);
  } finally {
    console.error = originalError;
  }

  assert.equal(response.statusCode, 500);
  assert.deepEqual(response.body, { error: "Internal server error" });
});

test("centralized error handling maps API errors and invalid Mongo IDs", () => {
  const notFoundResponse = createResponse();
  const invalidIdResponse = createResponse();

  errorHandler(new ApiError(404, "Release not found"), {}, notFoundResponse, assert.fail);
  errorHandler(
    Object.assign(new Error("Cast failed"), { name: "CastError" }),
    {},
    invalidIdResponse,
    assert.fail,
  );

  assert.equal(notFoundResponse.statusCode, 404);
  assert.deepEqual(notFoundResponse.body, { error: "Release not found" });
  assert.equal(invalidIdResponse.statusCode, 400);
  assert.deepEqual(invalidIdResponse.body, { error: "Invalid record ID" });
});
