import mongoose from "mongoose";

const incidentSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true },
  service: { type: String, required: true, trim: true },
  severity: {
    type: String,
    enum: ["Low", "Medium", "High", "Critical"],
    required: true,
  },
  status: {
    type: String,
    enum: ["Open", "Investigating", "Resolved"],
    default: "Open",
  },
  description: { type: String, default: "" },
  rootCause: { type: String, default: "" },
  resolution: { type: String, default: "" },
  reportedAt: { type: Date, default: Date.now },
  resolvedAt: { type: Date, default: null },
});

const Incident = mongoose.model("Incident", incidentSchema);

export default Incident;
