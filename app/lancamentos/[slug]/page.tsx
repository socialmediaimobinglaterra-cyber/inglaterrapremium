import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LancamentoLanding } from "@/components/lancamentos/LancamentoLanding";
import { getLancamentoBySlug } from "@/lib/queries/lancamentos";
import { absoluteUrl } from "@/lib/site";
import { lancamentoStructuredData, safeJsonLd } from "@/lib/lancamento-seo";
export const dynamic = "force-dynamic";
type PageProps = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const l = await getLancamentoBySlug(slug);
  if (!l) return { title: "Lançamento não encontrado", robots: { index: false, follow: false } };
  const title = `${l.nome} em ${l.bairro}, ${l.cidade} | Inglaterra Premium`;
  const description = (l.descricao || [l.nome,l.subtitulo,l.metragens].filter(Boolean).join(" · ")).slice(0,160);
  const url = absoluteUrl(`/lancamentos/${l.slug}`);
  const images = l.image ? [{url:l.image.startsWith("/") ? absoluteUrl(l.image):l.image,alt:l.nome}] : undefined;
  return { title, description, alternates:{canonical:url},openGraph:{title,description,url,type:"website",locale:"pt_BR",images},twitter:{card:"summary_large_image",title,description,images:images?.map(i=>i.url)} };
}
export default async function LancamentoPage({ params }: PageProps) {
  const { slug } = await params;
  const lancamento = await getLancamentoBySlug(slug);
  if (!lancamento) notFound();
  return <><script type="application/ld+json" dangerouslySetInnerHTML={{__html:safeJsonLd(lancamentoStructuredData(lancamento))}}/><LancamentoLanding lancamento={lancamento}/></>;
}
