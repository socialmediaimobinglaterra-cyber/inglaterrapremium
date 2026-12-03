import { NextResponse } from "next/server";
import { productionEffectsAllowed } from "@/lib/runtime-policy";
import { rdEventEnabled, rdEvents } from "@/lib/rd-policy";
import { deliverRdContact } from "@/lib/rd-contact-store";
import { INQUIRY_CONSENT } from "@/lib/property-inquiry";
import { LAUNCH_CONSENT_VERSION, parseLaunchInquiry, launchInquiryPayload, launchWhatsappUrl } from "@/lib/launch-inquiry";
import { getLancamentoBySlug } from "@/lib/queries/lancamentos";

export const runtime = "nodejs";
export const maxDuration = 30;
export async function POST(request: Request) {
  const reply = (message: string, status: number) => NextResponse.json({ ok: false, message }, { status, headers: { "Cache-Control": "no-store" } });
  if (!productionEffectsAllowed()) return reply("Envio indisponível neste ambiente de testes.", 503);
  if (request.headers.get("origin") !== new URL(request.url).origin) return reply("Origem não permitida.", 403);
  if (!request.headers.get("content-type")?.startsWith("application/json")) return reply("Formato inválido.", 415);
  if (!rdEventEnabled(rdEvents.compra) || !process.env.DATABASE_URL) return reply("Cadastro indisponível no momento. Tente novamente mais tarde.", 503);
  let lead;
  try {
    const reader = request.body?.getReader();
    if (!reader) return reply("Informe seus dados.", 400);
    const chunks: Uint8Array[] = []; let size = 0;
    while (true) {
      const { done, value } = await reader.read(); if (done) break;
      size += value.length;
      if (size > 12288) { await reader.cancel(); return reply("Solicitação muito grande.", 413); }
      chunks.push(value);
    }
    lead = parseLaunchInquiry(JSON.parse(Buffer.concat(chunks).toString("utf8")));
  } catch { return reply("Revise nome, telefone, e-mail e autorização para contato.", 400); }
  try {
    const launch = await getLancamentoBySlug(lead.slug);
    if (!launch) return reply("Lançamento indisponível.", 404);
    const result = await deliverRdContact(request, {
      fingerprint: JSON.stringify([LAUNCH_CONSENT_VERSION, "lancamento", lead.email, lead.phone, launch.id]),
      consentVersion: LAUNCH_CONSENT_VERSION, consent: INQUIRY_CONSENT,
      payload: launchInquiryPayload(lead, launch),
    }, process.env.RD_STATION_API_KEY!);
    return NextResponse.json({ ok: result.status === 200, message: result.message,
      ...(result.status === 200 ? { whatsapp: launchWhatsappUrl(launch.nome, launch.slug) } : {}),
    }, { status: result.status, headers: { "Cache-Control": "no-store", ...(result.retry ? { "Retry-After": String(result.retry) } : {}) } });
  } catch {
    console.error("launch_inquiry_unavailable");
    return reply("Não foi possível confirmar o cadastro. Tente novamente mais tarde.", 503);
  }
}
