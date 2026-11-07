import { cookies } from "next/headers";
import { STAFF_VIEW_COOKIE, staffApi } from "@/server/auth/staff-route";
import { noContent, parseJson } from "@/server/lib/http";
import { viewSchema } from "@/server/modules/admin";

/** PUT /api/admin/view — admins: switch between admin view and advisor view (own dossiers only). */
export const PUT = staffApi(
  async (req) => {
    const { view } = await parseJson(req, viewSchema);
    (await cookies()).set(STAFF_VIEW_COOKIE, view, { httpOnly: true, sameSite: "strict", secure: process.env.NODE_ENV === "production", path: "/" });
    return noContent();
  },
  { admin: true },
);
