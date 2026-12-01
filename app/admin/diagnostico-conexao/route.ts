import { getCurrentAdminUser } from "@/lib/admin/auth";
import { databaseDiagnostic, diagnosticHandler } from "@/lib/admin/database-diagnostic";
import { getPool } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const GET = diagnosticHandler(getCurrentAdminUser, () => databaseDiagnostic(getPool(), {
  id: process.env.VERCEL_DEPLOYMENT_ID, commit: process.env.VERCEL_GIT_COMMIT_SHA,
}));
