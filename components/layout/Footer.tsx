import Image from "next/image";
import Link from "next/link";
import { BLOG_URL } from "@/lib/blog-posts";
import { organization } from "@/lib/site";
import { contactSettings } from "@/lib/contact-settings";
import { PRIVACY_POLICY_PATH, PRIVACY_POLICY_TITLE } from "@/lib/privacy-policy";
import { getSiteNavigation } from "@/lib/queries/navigation";

type FooterItem = { label: string; href?: string; items?: { label: string; href: string }[] };
const linkClass = "nav-focus text-detail text-white/75 transition duration-200 hover:text-white";

export async function Footer() {
  const { condominios, lancamentos } = await getSiteNavigation()
    .catch(() => ({ condominios: [], lancamentos: [] }));
  const footerColumns: { title: string; links: FooterItem[] }[] = [
    { title: "Comprar", links: [
      { label: "Apartamentos", href: "/imoveis?negocio=Comprar&tipo=Apartamento" },
      { label: "Casas", href: "/imoveis?negocio=Comprar&tipo=Casa" },
      { label: "Coberturas", href: "/imoveis?negocio=Comprar&tipo=Cobertura" },
      { label: "Terrenos", href: "/imoveis?negocio=Comprar&tipo=Terreno" },
    ] },
    { title: "Produtos", links: [
      { label: "Condomínios", items: condominios },
      { label: "Inglaterra BTS", href: "/bts" },
      { label: "Lançamentos", items: lancamentos },
    ] },
    { title: "Empresa", links: [
      { label: "Sobre Nós", href: "/sobre" },
      { label: "Diretoria", href: "/sobre#diretoria" },
      { label: "Seja Corretor", href: contactSettings.careers },
    ] },
    { title: "Conteúdo", links: [
      { label: "Notícias", href: BLOG_URL },
      { label: "Bairros", href: "/imoveis#filtros" },
      { label: "Newsletter", href: "/#newsletter" },
      { label: "Instagram", href: "https://www.instagram.com/inglaterrapremium/" },
    ] },
  ];
  return (
    <footer className="site-container bg-navy pb-6 pt-12 text-white md:pb-7 md:pt-16">
      <div className="mb-9 grid grid-cols-1 gap-9 md:mb-13 md:grid-cols-3 lg:grid-cols-[2fr_1fr_1fr_1fr_1fr] md:gap-12">
        <div>
          <div className="mb-6">
            <Image
              alt="Inglaterra Premium"
              height={44}
              src="/images/logo-white.png"
              width={219}
              className="h-11 w-auto"
            />
          </div>
          <p className="max-w-[220px] text-detail leading-[1.9] text-white/75">
            Imóveis de alto padrão com curadoria e excelência há 25 anos em
            Londrina e região.
          </p>
          <div className="mt-5 flex flex-col gap-1.5">
            <p className="text-caption text-white/75">{organization.creci}</p>
            <p className="text-caption text-white/75"><a href={contactSettings.phoneHref}>{contactSettings.phone}</a></p>
            <p className="break-words text-caption text-white/75"><a className="nav-focus hover:underline" href={`mailto:${organization.email}`}>{organization.email}</a></p>
            <p className="text-caption text-white/75">
              {organization.address.streetAddress} - {organization.address.addressLocality} - {organization.address.addressRegion}, {organization.address.postalCode}
            </p>
          </div>
        </div>

        {footerColumns.map((column) => (
          <div key={column.title}>
            <p className="mb-[18px] text-caption font-medium uppercase tracking-[0.3em] text-sand">
              {column.title}
            </p>
            <div className="flex flex-col gap-2.5">
              {column.links.map((link) => link.items ? (
                <details key={link.label}>
                  <summary className={`${linkClass} cursor-pointer`}>{link.label}</summary>
                  <nav aria-label={link.label} className="mt-2 flex max-h-64 flex-col gap-2 overflow-y-auto pl-3">
                    {link.items.length ? link.items.map((item) => (
                      <Link className={linkClass} href={item.href} prefetch={false} key={item.href}>{item.label}</Link>
                    )) : <p className="text-detail text-white/75">Nenhum empreendimento disponível no momento.</p>}
                  </nav>
                </details>
              ) : link.href ? (
                <Link
                  className={linkClass}
                  href={link.href}
                  target={link.href.startsWith("https://") ? "_blank" : undefined}
                  rel={link.href.startsWith("https://") ? "noopener noreferrer" : undefined}
                  key={link.label}
                >
                  {link.label}
                </Link>
              ) : <span className="text-detail text-white/75" key={link.label}>{link.label}</span>)}
            </div>
          </div>
        ))}
      </div>

      <div className="mb-5 h-[3px] bg-terra" />
      <div className="flex flex-col items-start justify-between gap-2 md:flex-row md:items-center md:gap-0">
        <p className="text-caption text-white/75">
          © 2026 Inglaterra Premium · Todos os direitos reservados
        </p>
        <p className="text-caption text-white/75">
          <Link className="nav-focus hover:underline" href={PRIVACY_POLICY_PATH}>{PRIVACY_POLICY_TITLE}</Link>
        </p>
      </div>
    </footer>
  );
}
