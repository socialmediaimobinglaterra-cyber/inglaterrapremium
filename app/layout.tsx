import { CookiePreferences, GoogleAnalytics } from "@/components/analytics/GoogleAnalytics";
import { googleAnalyticsConfig } from "@/lib/google-analytics-config";
import type { Metadata } from "next";
import { headers } from "next/headers";
import { DM_Sans } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import { Footer } from "@/components/layout/Footer";
import { Header } from "@/components/layout/Header";
import { LeadAttributionCapture } from "@/components/layout/LeadAttributionCapture";
import { absoluteUrl, organization } from "@/lib/site";
import "./globals.css";

const dmSans = DM_Sans({
  subsets: ["latin"],
  variable: "--font-dm-sans",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(absoluteUrl("/")),
  title: "Inglaterra Premium",
  description: "Imóveis de alto padrão em Londrina.",
  icons: {
    icon: "/favicon.ico",
    apple: "/apple-touch-icon.png",
  },
  openGraph: {
    title: "Inglaterra Premium",
    description: "Imóveis de alto padrão em Londrina.",
    url: absoluteUrl("/"),
    siteName: "Inglaterra Premium",
    images: [{ url: absoluteUrl("/images/capa-hero.jpg"), alt: "Inglaterra Premium" }],
    locale: "pt_BR",
    type: "website",
  },
};

function organizationJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": ["Organization", "RealEstateAgent"],
    name: organization.name,
    legalName: organization.legalName,
    url: absoluteUrl("/"),
    logo: absoluteUrl("/images/logo-navy.png"),
    email: organization.email,
    telephone: organization.telephone,
    address: {
      "@type": "PostalAddress",
      streetAddress: organization.address.streetAddress,
      addressLocality: organization.address.addressLocality,
      addressRegion: organization.address.addressRegion,
      postalCode: organization.address.postalCode || undefined,
      addressCountry: organization.address.addressCountry,
    },
    areaServed: {
      "@type": "City",
      name: "Londrina",
      addressRegion: "PR",
      addressCountry: "BR",
    },
  };
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const requestHeaders = await headers();
  const isAdmin = requestHeaders.get("x-inglaterra-admin-path") === "1";
  const isCrmPreview = requestHeaders.get("x-inglaterra-crm-preview") === "1";

  const googleAnalytics = googleAnalyticsConfig();
  return (
    <html lang="pt-BR" className={dmSans.variable}>
      <head>
        {isAdmin || isCrmPreview || googleAnalytics ? null : (
          <script
            id="microsoft-clarity"
            type="text/javascript"
            dangerouslySetInnerHTML={{
              __html: `(function(c,l,a,r,i,t,y){
    c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};
    t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;
    y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);
})(window, document, "clarity", "script", "zfmbqfxb0z");`,
            }}
          />
        )}
      </head>
      <body className="bg-offwhite font-sans text-navy antialiased">
        <script
          dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationJsonLd()) }}
          type="application/ld+json"
        />
        {isAdmin || isCrmPreview ? null : <Header />}
        {isAdmin || isCrmPreview ? null : <LeadAttributionCapture />}
        {children}
        {isAdmin || isCrmPreview ? null : <Footer />}
        {!isAdmin && !isCrmPreview && googleAnalytics ? <>
          <div className="bg-navy px-6 pb-5 text-center text-white"><CookiePreferences /></div>
          <GoogleAnalytics {...googleAnalytics} />
        </> : null}
        {isCrmPreview ? null : <Analytics />}
      </body>
    </html>
  );
}
