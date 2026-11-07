import { staffApi } from "@/server/auth/staff-route";
import { adminService, csvResponse } from "@/server/modules/admin";
import { dossierFiltersFrom } from "@/server/modules/admin/filters";

/** GET /api/admin/dossiers/export — the filtered dossier list as CSV (logged). */
export const GET = staffApi(async (req, _ctx, viewer) => {
  const csv = await adminService().dossiersCsv(viewer, dossierFiltersFrom(Object.fromEntries(req.nextUrl.searchParams)));
  return csvResponse(csv, `fiskalis-dossiers-${new Date().toISOString().slice(0, 10)}.csv`);
});
