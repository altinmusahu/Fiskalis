import { staffApi } from "@/server/auth/staff-route";
import { created, parseJson } from "@/server/lib/http";
import { adminService, newDocumentTypeSchema } from "@/server/modules/admin";

/** POST /api/admin/document-types — new document type with its rules. */
export const POST = staffApi(async (req, _ctx, viewer) => created(await adminService().createDocumentType(viewer, await parseJson(req, newDocumentTypeSchema))), { admin: true });
