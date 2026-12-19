import { z } from "zod";

export const readinessCheckKeys = [
  "codeReview",
  "automatedTests",
  "databaseBackup",
  "environmentConfig",
  "rollbackPlan",
];

const readinessChecksSchema = z
  .object({
    codeReview: z.boolean().optional(),
    automatedTests: z.boolean().optional(),
    databaseBackup: z.boolean().optional(),
    environmentConfig: z.boolean().optional(),
    rollbackPlan: z.boolean().optional(),
  })
  .strict();

export const releaseSchema = z
  .object({
    version: z.string().trim().min(1),
    projectName: z.string().trim().min(1),
    environment: z.enum(["development", "staging", "production"]).optional(),
    description: z.string().optional(),
    status: z.enum(["DRAFT", "READY", "DEPLOYED"]).optional(),
    readinessChecks: readinessChecksSchema.optional(),
    deploymentNotes: z.string().optional(),
    deployedAt: z.iso.datetime().nullable().optional(),
  })
  .strict();

const releaseFields = {
  version: z.string().trim().min(1),
  projectName: z.string().trim().min(1),
  environment: z.enum(["development", "staging", "production"]).optional(),
  description: z.string().optional(),
};

export const releaseCreateSchema = z.object({
  ...releaseFields,
  environment: releaseFields.environment,
}).strict();

export const releaseUpdateSchema = z
  .object(releaseFields)
  .partial()
  .strict()
  .refine((release) => Object.keys(release).length > 0, {
    message: "At least one release field must be provided",
  });

export const releaseQuerySchema = z
  .object({
    environment: z.enum(["development", "staging", "production"]).optional(),
    status: z.enum(["DRAFT", "READY", "DEPLOYED"]).optional(),
    search: z.string().trim().min(1).optional(),
  })
  .strict();

export const readinessUpdateSchema = z
  .object({
    readinessChecks: readinessChecksSchema,
  })
  .strict()
  .refine(({ readinessChecks }) => Object.keys(readinessChecks).length > 0, {
    message: "At least one readiness check must be provided",
  });

export const deploymentSchema = z
  .object({
    deploymentNotes: z.string().optional(),
  })
  .strict();
