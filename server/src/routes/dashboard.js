import express from "express";
import Incident from "../models/Incident.js";
import Release from "../models/Release.js";

const router = express.Router();
const severities = ["Low", "Medium", "High", "Critical"];

router.get("/", async (req, res) => {
  const [
    totalReleases,
    deployedReleases,
    pendingReleases,
    openIncidents,
    criticalIncidents,
    ...severityCounts
  ] = await Promise.all([
    Release.countDocuments({}),
    Release.countDocuments({ status: "DEPLOYED" }),
    Release.countDocuments({ status: { $ne: "DEPLOYED" } }),
    Incident.countDocuments({ status: "Open" }),
    Incident.countDocuments({ severity: "Critical" }),
    ...severities.map((severity) => Incident.countDocuments({ severity })),
  ]);

  const incidentCountsBySeverity = Object.fromEntries(
    severities.map((severity, index) => [severity, severityCounts[index]]),
  );

  res.json({
    totalReleases,
    deployedReleases,
    pendingReleases,
    openIncidents,
    criticalIncidents,
    releaseSuccessRate: totalReleases
      ? (deployedReleases / totalReleases) * 100
      : 0,
    incidentCountsBySeverity,
  });
});

export default router;
