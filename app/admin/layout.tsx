import { getCurrentAdminUser } from "@/lib/admin/auth";
import { AdminShell } from "@/components/admin/AdminShell";
import { productionEffectsAllowed } from "@/lib/runtime-policy";
import "./admin.css";

export const metadata = { robots: { index: false, follow: false } };
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentAdminUser();
  return <AdminShell readOnly={!productionEffectsAllowed()} user={user ? { email: user.email, role: user.role } : null}>{children}</AdminShell>;
}
