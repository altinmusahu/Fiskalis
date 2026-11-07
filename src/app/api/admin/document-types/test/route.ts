import { staffApi } from "@/server/auth/staff-route";
import { ok, parseJson } from "@/server/lib/http";
import { adminService, testRulesSchema } from "@/server/modules/admin";

/** POST /api/admin/document-types/test — would these (unsaved) rules apply to this dossier? */
export const POST = staffApi(
  async (req, _ctx, viewer) => {
    const { dossierId, rules } = await parseJson(req, testRulesSchema);
    return ok(await adminService().testRules(viewer, dossierId, rules));
  },
  { admin: true },
);
