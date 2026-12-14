import { z } from "zod";

/** POST /api/ats-evaluations body — resumeId always; jdId OR jdText optional; resumeData & careerLevel optional. */
export const atsCheckSchema = z.object({
  resumeId: z.string().min(1),
  jdId: z.string().min(1).optional(),
  jdText: z.string().min(20).max(20000).optional(),
  resumeData: z.record(z.any()).optional(),
  careerLevel: z.enum(["entry", "mid", "senior"]).optional().default("entry"),
});

/** POST /api/ats-evaluations/rewrite-line body. */
export const atsRewriteLineSchema = z.object({
  resumeId: z.string().min(1),
  lineText: z.string().trim().min(3).max(2000),
  section: z.string().trim().min(1).max(60).optional().default("experience"),
  entryTitle: z.string().trim().max(200).optional().default(""),
  targetCheckId: z.string().trim().max(80).optional().default(""),
  targetRole: z.string().trim().max(200).optional().default(""),
});

/** POST /api/ats-evaluations/autofix body. */
export const atsAutoFixSchema = z.object({
  resumeId: z.string().min(1),
  careerLevel: z.enum(["entry", "mid", "senior"]).optional().default("entry"),
  targetTemplate: z.string().trim().min(1).max(80).optional().default("classic-ats-executive"),
});
