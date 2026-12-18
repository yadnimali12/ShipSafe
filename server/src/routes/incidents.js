import express from "express";
import mongoose from "mongoose";
import ApiError from "../middleware/apiError.js";
import validateRequest from "../middleware/validateRequest.js";
import Incident from "../models/Incident.js";
import {
  incidentCreateSchema,
  incidentQuerySchema,
  incidentUpdateSchema,
} from "../validators/incident.js";

const router = express.Router();

function assertValidIncidentId(id) {
  if (!mongoose.isObjectIdOrHexString(id)) {
    throw new ApiError(400, "Invalid record ID");
  }
}

function requireResolution(incident) {
  if (!incident.resolution?.trim()) {
    throw new ApiError(400, "Resolution is required before resolving an incident");
  }
}

router.post("/", validateRequest(incidentCreateSchema), async (req, res) => {
  const data = { ...req.body };

  if (data.status === "Resolved") {
    requireResolution(data);
    data.resolvedAt = new Date();
  }

  const incident = await Incident.create(data);
  res.status(201).json({ incident });
});

router.get("/", validateRequest(incidentQuerySchema, "query"), async (req, res) => {
  const filter = req.validated.query;
  const incidents = await Incident.find(filter).sort({ reportedAt: -1 });
  res.json({ incidents });
});

router.get("/:id", async (req, res) => {
  assertValidIncidentId(req.params.id);
  const incident = await Incident.findById(req.params.id);

  if (!incident) {
    throw new ApiError(404, "Incident not found");
  }

  res.json({ incident });
});

router.patch("/:id", validateRequest(incidentUpdateSchema), async (req, res) => {
  assertValidIncidentId(req.params.id);
  const incident = await Incident.findById(req.params.id);

  if (!incident) {
    throw new ApiError(404, "Incident not found");
  }

  const wasResolved = incident.status === "Resolved";
  const nextStatus = req.body.status ?? incident.status;
  const nextResolution = req.body.resolution ?? incident.resolution;
  if (nextStatus === "Resolved" && !nextResolution?.trim()) {
    throw new ApiError(400, "Resolution is required before resolving an incident");
  }

  Object.assign(incident, req.body);

  if (incident.status === "Resolved") {
    if (!wasResolved || !incident.resolvedAt) {
      incident.resolvedAt = new Date();
    }
  } else {
    incident.resolvedAt = null;
  }

  await incident.save();
  res.json({ incident });
});

export default router;
