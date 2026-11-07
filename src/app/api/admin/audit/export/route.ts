import { staffApi } from "@/server/auth/staff-route";
import { parseQuery } from "@/server/lib/http";
import { adminService, auditQuerySchema, csvResponse } from "@/server/modules/admin";

/** GET /api/admin/audit/export — the filtered access log as CSV (the export itself is logged). */
export const GET = staffApi(
  async (req, _ctx, viewer) => {
    const csv = await adminService().auditCsv(viewer, parseQuery(req, auditQuerySchema));
    return csvResponse(csv, `fiskalis-access-log-${new Date().toISOString().slice(0, 10)}.csv`);
  },
  { admin: true },
);
