import { productionEffectsAllowed } from "@/lib/runtime-policy";
import { NextResponse } from "next/server";
import { organization } from "@/lib/site";
export const runtime = "nodejs";
function textValue(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
}
function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
export async function POST(request: Request) {
  if (!productionEffectsAllowed()) return NextResponse.json({ ok: false, message: "Envio desativado neste ambiente." }, { status: 503 });
  if (request.headers.get("origin") !== new URL(request.url).origin) return NextResponse.json({ ok: false }, { status: 403 });
  const contentType = request.headers.get("content-type") ?? "";
  if (!contentType.startsWith("multipart/form-data;")) return NextResponse.json({ ok: false }, { status: 415 });
  let formData: FormData;
  try {
    const reader = request.body?.getReader();
    if (!reader) return NextResponse.json({ ok: false }, { status: 400 });
    const chunks: Uint8Array[] = []; let size = 0;
    while (true) {
      const { done, value } = await reader.read(); if (done) break;
      size += value.length;
      if (size > 16384) { await reader.cancel(); return NextResponse.json({ ok: false }, { status: 413 }); }
      chunks.push(value);
    }
    formData = await new Response(Buffer.concat(chunks), { headers: { "content-type": contentType } }).formData();
  } catch { return NextResponse.json({ ok: false }, { status: 400 }); }
  if (textValue(formData, "website")) return NextResponse.json({ ok: false }, { status: 400 });
  const perfil = textValue(formData, "perfil");
  const nome = textValue(formData, "nome");
  const empresa = textValue(formData, "empresa");
  const whatsapp = textValue(formData, "whatsapp");
  const email = textValue(formData, "email");
  const mensagem = textValue(formData, "mensagem");
  if (!perfil || !nome || !whatsapp) {
    return NextResponse.json(
      { ok: false, message: "Informe perfil, nome e WhatsApp para enviar." },
      { status: 400 }
    );
  }
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { ok: false, message: "Envio indisponível no momento." },
      { status: 503 }
    );
  }
  const from =
    process.env.ADMIN_EMAIL_FROM ??
    "Inglaterra Premium <onboarding@resend.dev>";
  const to = process.env.BTS_CONTACT_TO ?? organization.email;
  const subject = `Contato Inglaterra BTS - ${perfil}`;
  const plainText = [
    "Novo contato recebido pela página Inglaterra BTS.",
    "",
    `Perfil: ${perfil}`,
    `Nome: ${nome}`,
    empresa ? `Empresa: ${empresa}` : null,
    `WhatsApp: ${whatsapp}`,
    email ? `E-mail: ${email}` : null,
    mensagem ? `Mensagem: ${mensagem}` : null,
  ]
    .filter(Boolean)
    .join("\n");
  const rows = [
    ["Perfil", perfil],
    ["Nome", nome],
    ["Empresa", empresa],
    ["WhatsApp", whatsapp],
    ["E-mail", email],
    ["Mensagem", mensagem],
  ].filter(([, value]) => value);
  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to,
        subject,
        text: plainText,
        html: `
          <div style="font-family: Arial, sans-serif; color: #101a26;">
            <h1 style="font-size: 20px;">Novo contato Inglaterra BTS</h1>
            <table cellpadding="8" cellspacing="0" style="border-collapse: collapse;">
              ${rows
                .map(
                  ([label, value]) => `
                    <tr>
                      <td style="border: 1px solid #eee; font-weight: 700;">${escapeHtml(label)}</td>
                      <td style="border: 1px solid #eee;">${escapeHtml(value)}</td>
                    </tr>
                  `
                )
                .join("")}
            </table>
          </div>
        `,
      }),
    });
    if (!response.ok) {
      // Provider responses may include personal data; never log them.
      return NextResponse.json(
        { ok: false, message: "Não foi possível enviar sua mensagem agora." },
        { status: 502 }
      );
    }
    return NextResponse.json({
      ok: true,
      message: "Mensagem enviada. Nossa equipe entrará em contato.",
    });
  } catch {
    return NextResponse.json(
      { ok: false, message: "Não foi possível enviar sua mensagem agora." },
      { status: 502 }
    );
  }
}
