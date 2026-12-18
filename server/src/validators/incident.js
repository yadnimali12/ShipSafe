import { z } from "zod";

export const incidentSchema = z
  .object({
    title: z.string().trim().min(1),
    service: z.string().trim().min(1),
    severity: z.enum(["Low", "Medium", "High", "Critical"]),
    status: z.enum(["Open", "Investigating", "Resolved"]).optional(),
    description: z.string().optional(),
    rootCause: z.string().optional(),
    resolution: z.string().optional(),
    reportedAt: z.iso.datetime().optional(),
    resolvedAt: z.iso.datetime().nullable().optional(),
  })
  .strict();
