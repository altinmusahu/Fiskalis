import { notFound } from "next/navigation";

/** Unknown admin paths stay inside the admin panel's 404 (instead of the public site's). */
export default function UnknownAdminPage() {
  notFound();
}
