import { z } from "zod";

export const cancellationRequestSchema = z.object({ reason: z.string().trim().max(1000).optional() }).strict();
