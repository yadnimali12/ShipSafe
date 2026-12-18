import express from "express";
import mongoose from "mongoose";
import ApiError from "../middleware/apiError.js";
import validateRequest from "../middleware/validateRequest.js";
import Release from "../models/Release.js";
import {
  deploymentSchema,
  readinessCheckKeys,
  readinessUpdateSchema,
  releaseCreateSchema,
  releaseQuerySchema,
  releaseUpdateSchema,
} from "../validators/release.js";

const router = express.Router();

function assertValidReleaseId(id) {
  if (!mongoose.isObjectIdOrHexString(id)) {
    throw new ApiError(400, "Invalid record ID");
  }
}

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

router.post("/", validateRequest(releaseCreateSchema), async (req, res) => {
  const release = await Release.create(req.body);
  res.status(201).json({ release });
});

router.get("/", validateRequest(releaseQuerySchema, "query"), async (req, res) => {
  const { environment, status, search } = req.validated.query;
  const filter = {};

  if (environment) filter.environment = environment;
  if (status) filter.status = status;
  if (search) {
    const matcher = new RegExp(escapeRegExp(search), "i");
    filter.$or = [{ projectName: matcher }, { version: matcher }];
  }

  const releases = await Release.find(filter).sort({ createdAt: -1 });
  res.json({ releases });
});

router.get("/:id", async (req, res) => {
  assertValidReleaseId(req.params.id);
  const release = await Release.findById(req.params.id);

  if (!release) {
    throw new ApiError(404, "Release not found");
  }

  res.json({ release });
});

router.patch("/:id", validateRequest(releaseUpdateSchema), async (req, res) => {
  assertValidReleaseId(req.params.id);
  const release = await Release.findByIdAndUpdate(
    req.params.id,
    { $set: req.body },
    { new: true, runValidators: true },
  );

  if (!release) {
    throw new ApiError(404, "Release not found");
  }

  res.json({ release });
});

router.patch(
  "/:id/readiness",
  validateRequest(readinessUpdateSchema),
  async (req, res) => {
    assertValidReleaseId(req.params.id);
    const release = await Release.findById(req.params.id);

    if (!release) {
      throw new ApiError(404, "Release not found");
    }

    if (release.status === "DEPLOYED") {
      throw new ApiError(409, "Readiness checks cannot change after deployment");
    }

    Object.assign(release.readinessChecks, req.body.readinessChecks);
    release.status = readinessCheckKeys.every(
      (key) => release.readinessChecks[key] === true,
    )
      ? "READY"
      : "DRAFT";

    await release.save();
    res.json({ release });
  },
);

router.post(
  "/:id/deploy",
  validateRequest(deploymentSchema),
  async (req, res) => {
    assertValidReleaseId(req.params.id);
    const release = await Release.findById(req.params.id);

    if (!release) {
      throw new ApiError(404, "Release not found");
    }

    const checksPassed = readinessCheckKeys.every(
      (key) => release.readinessChecks[key] === true,
    );
    if (release.status !== "READY" || !checksPassed) {
      throw new ApiError(409, "Release must pass all readiness checks before deployment");
    }

    release.status = "DEPLOYED";
    release.deploymentNotes = req.body.deploymentNotes ?? "";
    release.deployedAt = new Date();
    await release.save();

    res.json({ release });
  },
);

export default router;
