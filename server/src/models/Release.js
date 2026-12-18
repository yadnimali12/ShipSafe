import mongoose from "mongoose";

const readinessChecksSchema = new mongoose.Schema(
  {
    codeReview: { type: Boolean, default: false },
    automatedTests: { type: Boolean, default: false },
    databaseBackup: { type: Boolean, default: false },
    environmentConfig: { type: Boolean, default: false },
    rollbackPlan: { type: Boolean, default: false },
  },
  { _id: false },
);

const releaseSchema = new mongoose.Schema(
  {
    version: { type: String, required: true, trim: true },
    projectName: { type: String, required: true, trim: true },
    environment: {
      type: String,
      enum: ["development", "staging", "production"],
      default: "development",
    },
    description: { type: String, default: "" },
    status: {
      type: String,
      enum: ["DRAFT", "READY", "DEPLOYED"],
      default: "DRAFT",
    },
    readinessChecks: {
      type: readinessChecksSchema,
      default: () => ({}),
    },
    deploymentNotes: { type: String, default: "" },
    deployedAt: { type: Date, default: null },
  },
  { timestamps: true },
);

const Release = mongoose.model("Release", releaseSchema);

export default Release;
