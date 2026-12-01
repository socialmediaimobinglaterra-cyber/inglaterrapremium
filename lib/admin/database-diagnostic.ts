import type { Pool } from "pg";

// No request-controlled SQL, DDL, contact data, connection strings or raw errors.
export async function databaseDiagnostic(pool: Pool, deployment: { id?: string; commit?: string }) {
  const host = pool.options.host ?? "";
  if (!/^[a-zA-Z0-9.-]+$/.test(host)) throw new Error("Invalid diagnostic host");
  const client = await pool.connect();
  let broken = false;
  try {
    await client.query("BEGIN READ ONLY");
    await client.query("SET LOCAL statement_timeout = '5000'");
    const identity = await client.query(`SELECT current_database() AS database, current_user AS role,
      current_setting('server_version') AS version,
      current_setting('transaction_read_only') AS read_only,
      current_setting('default_transaction_read_only') AS default_read_only,
      has_schema_privilege(current_user, 'public', 'USAGE') AS schema_usage,
      has_schema_privilege(current_user, 'public', 'CREATE') AS schema_create`);
    const tables = await client.query(`SELECT c.relname AS name, pg_get_userbyid(c.relowner) AS owner,
      c.relrowsecurity AS rls, c.relforcerowsecurity AS force_rls,
      has_table_privilege(current_user,c.oid,'SELECT') AS can_select,
      has_table_privilege(current_user,c.oid,'INSERT') AS can_insert,
      has_table_privilege(current_user,c.oid,'UPDATE') AS can_update
      FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace
      WHERE n.nspname='public' AND c.relname IN ('rd_station_conversions','rd_station_conversions_retired',
      'rd_contact_delivery','rd_contact_quota','saved_search_delivery','saved_search_quota') ORDER BY c.relname`);
    const tls = await client.query("SELECT ssl, version FROM pg_stat_ssl WHERE pid=pg_backend_pid()");
    const ssl = pool.options.ssl;
    return {
      deployment: { id: deployment.id, commit: deployment.commit },
      connection: { host, kind: host.includes("-pooler.") ? "pooled" : "direct",
        certificateVerification: typeof ssl === "object" && ssl !== null && ssl.rejectUnauthorized === true },
      database: identity.rows[0], tables: tables.rows,
      // pg_stat_ssl describes the Postgres backend leg, not necessarily client-to-pooler TLS.
      backendTls: tls.rows[0] ?? null,
    };
  } finally {
    try { await client.query("ROLLBACK"); } catch { broken = true; }
    client.release(broken);
  }
}

export function diagnosticHandler(authenticate: () => Promise<{ role: string } | null>, inspect: () => Promise<unknown>) {
  return async function GET() {
    const headers = { "Cache-Control": "no-store", "X-Robots-Tag": "noindex, nofollow", "Referrer-Policy": "no-referrer" };
    try {
      const user = await authenticate();
      if (user?.role !== "admin") return Response.json({ error: "Acesso restrito." }, { status: 403, headers });
      return Response.json(await inspect(), { headers });
    } catch { return Response.json({ error: "Diagnóstico indisponível." }, { status: 503, headers }); }
  };
}
