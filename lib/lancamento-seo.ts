import type { LancamentoDetail } from "./queries/lancamentos";
import { absoluteUrl } from "./site";
export function lancamentoStructuredData(l: LancamentoDetail) {
  const url = absoluteUrl(`/lancamentos/${l.slug}`);
  const questions = [...l.perguntas, { pergunta: "Como consultar valores e unidades disponíveis?", resposta: `Solicite atendimento à Inglaterra Premium para consultar as condições comerciais e a disponibilidade atual do ${l.nome}.` }];
  return { "@context":"https://schema.org", "@graph":[
    { "@type":"WebPage", "@id":url, url, name:`${l.nome} — ${l.bairro}, ${l.cidade}`, description:l.descricao ?? l.subtitulo,
      image:l.image ? (l.image.startsWith("/")?absoluteUrl(l.image):l.image) : undefined,
      about:{"@type":"Place",name:l.nome,address:{"@type":"PostalAddress",streetAddress:l.endereco || undefined,addressLocality:l.cidade,addressRegion:l.estado,addressCountry:"BR"}} },
    { "@type":"BreadcrumbList", itemListElement:[{"@type":"ListItem",position:1,name:"Início",item:absoluteUrl("/")},{"@type":"ListItem",position:2,name:l.nome,item:url}] },
    { "@type":"FAQPage", mainEntity:questions.map(q=>({"@type":"Question",name:q.pergunta,acceptedAnswer:{"@type":"Answer",text:q.resposta}})) },
  ] };
}
export function safeJsonLd(value: unknown) { return JSON.stringify(value).replace(/</g,"\\u003c"); }
