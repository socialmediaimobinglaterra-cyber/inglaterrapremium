import { adminSessionSecret, requireProductionEffect } from "@/lib/runtime-policy";
import "server-only";
import { createHash, randomInt, timingSafeEqual } from "node:crypto";
import { getPool } from "@/lib/db";
import { getAdminUserByEmail, normalizeAdminEmail } from "@/lib/admin/auth";

const CODE_TTL_MINUTES = 10;

class LoginDeliveryError extends Error {
  constructor(readonly status: number) {
    super("Falha no serviço de envio do código.");
  }
}

// Only fixed categories and HTTP status are logged. Never log provider bodies,
// connection strings, recipients, credentials or the one-time code.
function logRequestFailure(stage: string, error: unknown) {
  const code = (error as { code?: unknown } | null)?.code;
  const knownCodes = new Set(["42P01", "42703", "42501", "28P01", "28000", "25006", "53300", "57P01", "ECONNREFUSED", "ECONNRESET", "ETIMEDOUT", "ENOTFOUND", "CERT_HAS_EXPIRED", "UNABLE_TO_VERIFY_LEAF_SIGNATURE"]);
  console.error("admin_login_code_failed", {
    stage,
    code: typeof code === "string" && knownCodes.has(code) ? code : "unclassified",
    ...(error instanceof LoginDeliveryError ? { providerStatus: error.status } : {}),
  });
}

function hashCode(code: string) {
  return createHash("sha256").update(code).digest("hex");
}

function generateCode() {
  return String(randomInt(100000, 1000000));
}

function safeCompare(left: string, right: string) {
  const leftBuffer = Buffer.from(left);
  const rightBuffer = Buffer.from(right);

  return (
    leftBuffer.length === rightBuffer.length &&
    timingSafeEqual(leftBuffer, rightBuffer)
  );
}

async function sendLoginCodeEmail(email: string, code: string) {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    throw new Error("RESEND_API_KEY não configurada.");
  }

  const from =
    process.env.ADMIN_EMAIL_FROM ??
    "Inglaterra Premium <onboarding@resend.dev>";

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from,
      to: email,
      subject: "Seu código de acesso ao Admin Inglaterra Premium",
      text: `Seu código de acesso é ${code}. Ele expira em ${CODE_TTL_MINUTES} minutos.`,
      html: `
        <div style="font-family: Arial, sans-serif; color: #101a26;">
          <p>Seu código de acesso ao Admin Inglaterra Premium é:</p>
          <p style="font-size: 28px; letter-spacing: 6px; font-weight: 700;">${code}</p>
          <p>Ele expira em ${CODE_TTL_MINUTES} minutos.</p>
        </div>
      `,
    }),
  });

  if (!response.ok) {
    throw new LoginDeliveryError(response.status);
  }
}

export async function requestLoginCode(email: string) {
  let stage = "environment";
  try {
  requireProductionEffect();
  stage = "session_configuration";
  if (!adminSessionSecret()) throw new Error("ADMIN_SESSION_SECRET não configurado.");
  const normalizedEmail = normalizeAdminEmail(email);
  stage = "user_lookup";
  const user = await getAdminUserByEmail(normalizedEmail);

  if (!user) {
    return { sent: false };
  }

  const code = generateCode();
  stage = "code_storage";
  const pool = getPool();

  await pool.query(
    `
      update admin_login_codes
      set used_at = now()
      where email = $1 and used_at is null
    `,
    [normalizedEmail]
  );
  await pool.query(
    `
      insert into admin_login_codes (email, code, expires_at)
      values ($1, $2, now() + interval '10 minutes')
    `,
    [normalizedEmail, hashCode(code)]
  );

  stage = "email_configuration";
  if (!process.env.RESEND_API_KEY?.trim()) throw new Error("RESEND_API_KEY não configurada.");
  stage = "email_delivery";
  await sendLoginCodeEmail(normalizedEmail, code);

  return { sent: true };
  } catch (error) {
    logRequestFailure(stage, error);
    throw error;
  }
}

export async function verifyLoginCode(email: string, code: string) {
  requireProductionEffect();
  if (!adminSessionSecret()) return null;
  const normalizedEmail = normalizeAdminEmail(email);
  const cleanCode = code.trim();
  const user = await getAdminUserByEmail(normalizedEmail);

  if (!user || !/^\d{6}$/.test(cleanCode)) return null;

  const pool = getPool();
  const result = await pool.query(
    `
      select ctid, code
      from admin_login_codes
      where email = $1
        and used_at is null
        and expires_at > now()
      order by expires_at desc
      limit 1
    `,
    [normalizedEmail]
  );

  const row = result.rows[0];
  if (!row || !safeCompare(row.code, hashCode(cleanCode))) {
    return null;
  }

  const consumed = await pool.query(
    `
      update admin_login_codes
      set used_at = now()
      where ctid = $1::tid and used_at is null and expires_at > now()
    `,
    [row.ctid]
  );

  return consumed.rowCount === 1 ? user : null;
}
