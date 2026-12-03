import { parsePropertyInquiry } from "./property-inquiry";
import { absoluteUrl } from "./site";
import { rdEvents } from "./rd-policy";
export const LAUNCH_CONSENT_VERSION = "contato-imovel-v2";
export const launchCtas = ["hero", "unidades", "localizacao", "contato", "mobile"] as const;
export function parseLaunchInquiry(value: unknown) {
  const body = value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : {};
  const lead = parsePropertyInquiry({ ...body, message: "Interesse no lançamento", foco: "venda" });
  const cta = launchCtas.includes(body.cta as typeof launchCtas[number]) ? String(body.cta) : "contato";
  return { ...lead, cta };
}
export function launchInquiryPayload(lead: ReturnType<typeof parseLaunchInquiry>, launch: { id: string; nome: string; slug: string; cidade: string; bairro: string }) {
  return { event_type: "CONVERSION", event_family: "CDP", payload: {
    conversion_identifier: rdEvents.compra,
    name: lead.name, email: lead.email, mobile_phone: lead.phone,
    cf_marca_de_origem: "Premium",
    cf_empreendimento_de_interesse: launch.nome,
    cf_titulo_do_imovel_de_interesse: launch.nome,
    cf_url_imovel: absoluteUrl(`/lancamentos/${encodeURIComponent(launch.slug)}`),
    cf_cidade_de_interesse: launch.cidade, cf_bairros_de_interesse: launch.bairro,
    cf_mensagem_do_interessado: `Solicitação de informações sobre ${launch.nome}. LP: ${launch.slug}. CTA: ${lead.cta}.`,
    ...lead.attribution,
    tags: ["inglaterra-premium", "contato-lancamento", "converteu-lp-lancamentos", `lp:${launch.slug}`, `cta:${lead.cta}`],
  } };
}
export function launchWhatsappUrl(nome: string, slug: string) {
  const url = new URL("https://wa.me/5543967271660");
  url.searchParams.set("text", `Olá! Gostaria de receber informações sobre ${nome}. Vim pela página ${absoluteUrl(`/lancamentos/${encodeURIComponent(slug)}`)}.`);
  return url.toString();
}
