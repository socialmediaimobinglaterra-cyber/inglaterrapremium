"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { conversionAttribution, preferencePages, premiumPreferenceUrl } from "@/lib/rd-station-client";

const labels = { compra: "Preferências de compra", locacao: "Preferências de locação", investidor: "Preferências de investimento", proprietario: "Preferências do proprietário" };
export function PreferenceLinks({ journeys, dark = false }: { journeys: Array<keyof typeof preferencePages>; dark?: boolean }) {
  const pathname = usePathname();
  const [attribution, setAttribution] = useState<Record<string, string>>({});
  useEffect(() => { setAttribution(conversionAttribution(window.location.search)); }, [pathname]);
  return <nav aria-label="Atualizar preferências" className={`flex flex-wrap gap-3 text-xs underline ${dark ? "text-white" : "text-navy"}`}>
    {journeys.map(journey => <a key={journey} href={premiumPreferenceUrl(preferencePages[journey], attribution)}
      onClick={event => { event.currentTarget.href = premiumPreferenceUrl(preferencePages[journey], conversionAttribution(window.location.search)); }}
      onContextMenu={event => { event.currentTarget.href = premiumPreferenceUrl(preferencePages[journey], conversionAttribution(window.location.search)); }}>
      {labels[journey]}
    </a>)}
  </nav>;
}
