import { z } from "zod";

/** Only the dossier: the server decides the amount. */
export const startPaymentSchema = z.object({ dossierId: z.uuid() }).strict();
