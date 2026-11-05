import { z } from "zod";

/** Request schemas for the files module — parsed in routes, consumed by the service. */

export const fileIdParams = z.object({ id: z.uuid() });

export const listFilesQuery = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});
export type ListFilesQuery = z.infer<typeof listFilesQuery>;
