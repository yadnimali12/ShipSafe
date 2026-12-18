import { z } from "zod";

export const releaseSchema = z
  .object({
    version: z.string().trim().min(1),
    projectName: z.string().trim().min(1),
    environment: z.enum(["development", "staging", "production"]).optional(),
    description: z.string().optional(),
    status: z.enum(["DRAFT", "READY", "DEPLOYED"]).optional(),
    readinessChecks: z
      .object({
        codeReview: z.boolean().optional(),
        automatedTests: z.boolean().optional(),
        databaseBackup: z.boolean().optional(),
        environmentConfig: z.boolean().optional(),
        rollbackPlan: z.boolean().optional(),
      })
      .strict()
      .optional(),
    deploymentNotes: z.string().optional(),
    deployedAt: z.iso.datetime().nullable().optional(),
  })
  .strict();
