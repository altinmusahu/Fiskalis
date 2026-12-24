import "server-only";
import { getDb } from "@/server/db/client";
import { paymentsService } from "@/server/modules/payments";
import { CancellationsService } from "./cancellations.service";

export const cancellationsService = () => new CancellationsService(getDb(), paymentsService());

export { cancellationRequestSchema } from "./cancellations.validation";
export type { CancellationOverview } from "./cancellations.service";
