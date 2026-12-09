"use client";
import { trackGoogleEvent } from "@/lib/google-analytics-client";

import { CondominiumFee } from "@/components/ui/CondominiumFee";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState, useTransition } from "react";
import type {
  ImovelSearchFilters,
  ImovelSearchPage,
  ImovelSearchResult,
} from "@/lib/queries/imoveis";
import { imageUrlOrFallback } from "@/lib/images";
import type { CrmConversationListing } from "@/lib/crm-conversation";
import MobiliaTag from "@/components/MobiliaTag";
import { IntelligentSearchPanel } from "@/components/search/IntelligentSearchPanel";
import { NEGOCIO_OPTIONS, getValorOptions } from "@/lib/search-options";
import { SaveSearchDialog } from "@/components/search/SaveSearchDialog";
import { filtersToSearchParams } from "@/lib/search-url";

type Props = {
  initialSearchPage: ImovelSearchPage;
  initialNegocio?: (typeof NEGOCIO_OPTIONS)[number];
  initialNaturalQuery?: string;
  initialMapSelection?: string;
  initialFilters?: ImovelSearchFilters;
  bairros: string[];
  /** Condomínios premium que têm imóveis (filtro por condomínio). */
  condominios?: string[];
  tipos: string[];
  crmPreview?: boolean;
};

type AiInterpretationNotice = {
  interpreted: string[];
  naoInterpretado: string[];
};

const SEARCH_PER_PAGE = 24;
const SUITES_OPTIONS = [
  { label: "Não definido", value: null },
  { label: "2+ suítes", value: 2 },
  { label: "3+ suítes", value: 3 },
  { label: "4+ suítes", value: 4 },
  { label: "5+ suítes", value: 5 },
] as const;

function currency(value: number | null) {
  if (value === null) return "Sob consulta";
  return value.toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
    maximumFractionDigits: 0,
  });
}

function area(value: number | null) {
  if (value === null) return "Área sob consulta";
  return `${value.toLocaleString("pt-BR", { maximumFractionDigits: 0 })} m²`;
}

function describeAiFilters(filters: ImovelSearchFilters) {
  const labels = [
    filters.mapSelection ? "Localização selecionada no mapa" : null,
    filters.tipo,
    filters.bairro,
    filters.condominio,
    filters.mobiliado ? "Mobiliado" : null,
    filters.negocio === "Alugar" ? "Locação" : filters.negocio === "Comprar" ? "Venda" : null,
    filters.suitesMinimas ? `${filters.suitesMinimas}+ suítes` : null,
    filters.vagasMinimas ? `${filters.vagasMinimas}+ vagas` : null,
    filters.quartosMinimos ? `${filters.quartosMinimos}+ quartos` : null,
    filters.areaMinima ? `a partir de ${area(filters.areaMinima)}` : null,
    filters.areaMaxima != null ? `até ${area(filters.areaMaxima)}` : null,
    filters.valorMinimo != null
      ? `acima de ${currency(filters.valorMinimo)}`
      : null,
    filters.valorMaximo != null ? `até ${currency(filters.valorMaximo)}` : null,
  ];

  return labels.filter((label): label is string => Boolean(label));
}

function IconFiltros() {
  return (
    <svg fill="none" height="16" viewBox="0 0 16 16" width="16" xmlns="http://www.w3.org/2000/svg">
      <path d="M1 4h14M4 8h8M6.5 12h3" stroke="#101a26" strokeLinecap="round" strokeWidth="1.3" />
      <circle cx="4" cy="4" fill="#ffffff" r="1.3" stroke="#101a26" strokeWidth="1.1" />
      <circle cx="10" cy="8" fill="#ffffff" r="1.3" stroke="#101a26" strokeWidth="1.1" />
      <circle cx="7" cy="12" fill="#ffffff" r="1.3" stroke="#101a26" strokeWidth="1.1" />
    </svg>
  );
}

function IconSalvar() {
  return (
    <svg fill="none" height="15" viewBox="0 0 16 16" width="15" xmlns="http://www.w3.org/2000/svg">
      <path d="M3 2h10v12l-5-3-5 3V2z" stroke="currentColor" strokeLinejoin="round" strokeWidth="1.3" />
    </svg>
  );
}

function PillSelect({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: string[];
}) {
  const selectId = `filtro-${label
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")}`;

  return (
    <div className="relative h-14 min-w-0 rounded-lg border border-navy/10 bg-white/50 py-1.5 pl-3.5 pr-8 transition-colors hover:border-navy/25 focus-within:border-terra/60 focus-within:ring-1 focus-within:ring-terra/20">
      <label className="block text-xs leading-[18px] text-navy/65" htmlFor={selectId}>
        {label}
      </label>
      <select
        className="block h-6 w-full min-w-0 cursor-pointer appearance-none truncate border-0 bg-transparent text-sm font-medium text-navy outline-none disabled:cursor-wait disabled:opacity-60"
        title={value}
        id={selectId}
        onChange={(event) => onChange(event.target.value)}
        value={value}
      >
        {options.map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </select>
      <span aria-hidden="true" className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs text-navy/55">
        ▾
      </span>
    </div>
  );
}

function ListingCard({ imovel, negocio }: { imovel: CrmConversationListing; negocio: (typeof NEGOCIO_OPTIONS)[number] }) {
  const price = negocio === "Alugar" ? imovel.precoLocacao : imovel.precoVenda;
  const image = imageUrlOrFallback(imovel.image);

  return (
    <Link target="_blank" rel="noopener noreferrer" className="group block text-inherit no-underline" aria-disabled={imovel.crmDisplay && !imovel.crmDisplay.href ? true : undefined} onClick={event => { if (imovel.crmDisplay && !imovel.crmDisplay.href) event.preventDefault(); }} href={imovel.crmDisplay ? imovel.crmDisplay.href ?? "#" : `/imoveis/${imovel.slug}?foco=${negocio === "Alugar" ? "locacao" : "venda"}`}>
      <div className="relative aspect-[4/3] cursor-pointer overflow-hidden bg-[#1e1e1e] md:aspect-[5/4]">
        {imovel.crmDisplay ? (imovel.image ? <img alt={imovel.titulo} className="h-full w-full object-cover transition duration-700 group-hover:scale-105" src={imovel.image} /> : <span className="flex h-full items-center justify-center text-sm text-white">Foto indisponível</span>) : <Image
          alt={`${imovel.titulo} — ${imovel.bairro}, Londrina`}
          className="h-full w-full object-cover transition duration-700 group-hover:scale-105"
          fill
          sizes="(min-width: 768px) 33vw, 100vw"
          src={image}
        />}
        {imovel.tag ? <span className="absolute left-3.5 top-3.5 border border-white/40 px-2.5 py-[5px] text-caption uppercase tracking-[0.3em] text-white">
          {imovel.tag}
        </span> : null}
        {imovel.mobilia ? <span className="absolute bottom-3.5 left-3.5"><MobiliaTag mobilia={imovel.mobilia} /></span> : null}
      </div>
      <div className="pt-4">
        {imovel.codigo ? <p className="mb-1.5 text-detail text-navy">Ref. {imovel.codigo}</p> : null}
        <p className="mb-1.5 text-detail tracking-[0.06em] text-navy">
          {imovel.bairro}, {imovel.crmDisplay ? imovel.cidade : "Londrina"}
        </p>
        <h3 className="mb-2.5 text-base font-normal leading-[1.3] tracking-[0.01em] text-navy">
          {imovel.titulo}
        </h3>
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-2 border-t border-navy/10 pt-2.5">
          <span className="text-detail text-navy">
            {imovel.crmDisplay?.area ?? area(imovel.area)}
            {imovel.suites && imovel.suites > 0 ? ` · ${imovel.suites} ${imovel.suites === 1 ? "suíte" : "suítes"}` : ""}
            {imovel.vagas && imovel.vagas > 0 ? ` · ${imovel.vagas} ${imovel.vagas === 1 ? "vaga" : "vagas"}` : ""}
          </span>
          <span className="shrink-0 text-[17px] text-navy">{imovel.crmDisplay?.price ?? currency(price)}</span>
        </div>
        <CondominiumFee value={imovel.precoCondominio} />
      </div>
    </Link>
  );
}

export function BuscaImoveisClient({
  initialSearchPage,
  initialNegocio = "Comprar",
  initialNaturalQuery,
  initialMapSelection,
  initialFilters,
  bairros,
  condominios = [],
  tipos,
  crmPreview = false,
}: Props) {
  const [imoveis, setImoveis] = useState(initialSearchPage.imoveis);
  const [total, setTotal] = useState(initialSearchPage.total);
  const [page, setPage] = useState(initialSearchPage.page);
  const [hasMore, setHasMore] = useState(initialSearchPage.hasMore);
  const [currentFilters, setCurrentFilters] = useState<ImovelSearchFilters>({ ...initialFilters, negocio: initialNegocio, order: initialFilters?.order ?? "relevancia", mapSelection: initialMapSelection ?? initialFilters?.mapSelection });
  const filtersRef = useRef(currentFilters);
  const [savedSearchFilters, setSavedSearchFilters] = useState<ImovelSearchFilters | null>(null);
  const [moreFiltersOpen, setMoreFiltersOpen] = useState(false);
  const secondaryFilterCount = Number(Boolean(currentFilters.condominio)) + Number(Boolean(currentFilters.suitesMinimas)) + Number(currentFilters.mobiliado === true);
  const requestSequence = useRef(0);
  const aiBusyRef = useRef(false);
  const manualBusyRef = useRef(false);
  const loadingMoreRef = useRef(false);
  const [naturalQuery, setNaturalQuery] = useState(initialNaturalQuery ?? "");
  const [aiNote, setAiNote] = useState("");
  const [aiInterpretationNotice, setAiInterpretationNotice] = useState<AiInterpretationNotice | null>(null);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [isAiSearching, setIsAiSearching] = useState(false);
  const [hasAiSearched, setHasAiSearched] = useState(false);
  const [isPending, startTransition] = useTransition();
  const busy = isAiSearching || isPending || isLoadingMore;
  const initialNaturalQueryHandled = useRef(false);
  const negocio = currentFilters.negocio ?? initialNegocio;
  const bairro = currentFilters.bairro ?? "Todos os bairros";
  const tipo = currentFilters.tipo ?? "Todos os tipos";
  const order = currentFilters.order ?? "relevancia";
  const bairroOptions = [...new Set(["Todos os bairros", ...bairros, ...(currentFilters.bairro ? [currentFilters.bairro] : [])])];
  const condominio = currentFilters.condominio ?? "Todos os condomínios";
  const condominioOptions = [...new Set(["Todos os condomínios", ...condominios, ...(currentFilters.condominio ? [currentFilters.condominio] : [])])];
  const tipoOptions = [...new Set(["Todos os tipos", ...tipos, ...(currentFilters.tipo ? [currentFilters.tipo] : [])])];
  const valorOptions = [...getValorOptions(negocio)];
  let valorOption = valorOptions.find(v => v.valorMinimo === (currentFilters.valorMinimo ?? null) && v.valorMaximo === (currentFilters.valorMaximo ?? null));
  if (!valorOption) {
    valorOption = {
      label: [currentFilters.valorMinimo != null ? `De ${currency(currentFilters.valorMinimo)}` : "", currentFilters.valorMaximo != null ? `até ${currency(currentFilters.valorMaximo)}` : ""].filter(Boolean).join(" "),
      valorMinimo: currentFilters.valorMinimo ?? null, valorMaximo: currentFilters.valorMaximo ?? null,
    };
    valorOptions.push(valorOption);
  }
  const valor = valorOption.label;
  const suitesOptions: {label: string; value: number | null}[] = [...SUITES_OPTIONS];
  let suitesOption = suitesOptions.find(v => v.value === (currentFilters.suitesMinimas ?? null));
  if (!suitesOption) {
    suitesOption = { label: `${currentFilters.suitesMinimas}+ suítes`, value: currentFilters.suitesMinimas ?? null };
    suitesOptions.push(suitesOption);
  }
  const suites = suitesOption.label;

  function saveFilters(filters: ImovelSearchFilters) {
    filtersRef.current = filters;
    setCurrentFilters(filters);
    if (!crmPreview) {
      const url = new URL(window.location.href);
      url.search = filtersToSearchParams(filters, url.searchParams).toString();
      if (url.pathname === "/imoveis/alugar" && filters.negocio === "Comprar") url.pathname = "/imoveis";
      window.history.replaceState(window.history.state, "", `${url.pathname}${url.search}${url.hash}`);
    }
  }
  async function runSearch(filters: ImovelSearchFilters, options: {page?: number; append?: boolean} = {}) {
    const sequence = ++requestSequence.current;
    const nextPage = options.page ?? 1;
    const response = await fetch(crmPreview ? "/preview/crm/api/search" : "/api/imoveis/search", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...filters, page: nextPage, perPage: SEARCH_PER_PAGE }),
    });
    const data = await response.json();
    if (sequence !== requestSequence.current) return false;
    if (!response.ok || !data.ok) throw new Error("search_failed");
    if (!crmPreview && !options.append) {
      const context = { business_type: filters.negocio ?? undefined, result_count: Number(data.total) };
      trackGoogleEvent("property_search", context);
      if (data.total === 0) trackGoogleEvent("search_no_results", context);
    }
    const nextImoveis: ImovelSearchResult[] = Array.isArray(data.imoveis) ? data.imoveis : [];
    setImoveis(current => Array.from(new Map((options.append ? [...current, ...nextImoveis] : nextImoveis).map(item => [item.slug, item])).values()));
    setTotal(data.total);
    setPage(data.page);
    setHasMore(Boolean(data.hasMore));
    return true;
  }
  function updateFilters(nextFilters: ImovelSearchFilters) {
    if (aiBusyRef.current || manualBusyRef.current || loadingMoreRef.current) return;
    manualBusyRef.current = true;
    setAiNote("");
    startTransition(async () => {
      try {
        if (await runSearch(nextFilters)) {
          saveFilters(nextFilters);
          setAiInterpretationNotice(current => current ? { ...current, interpreted: describeAiFilters(nextFilters) } : null);
        }
      }
      catch { setAiNote("Não foi possível atualizar os resultados. Tente novamente."); }
      finally { manualBusyRef.current = false; }
    });
  }
  function onBairroChange(value: string) { updateFilters({ ...filtersRef.current, bairro: value === "Todos os bairros" ? null : value }); }
  function onCondominioChange(value: string) { updateFilters({ ...filtersRef.current, condominio: value === "Todos os condomínios" ? null : value }); }
  function onTipoChange(value: string) { updateFilters({ ...filtersRef.current, tipo: value === "Todos os tipos" ? null : value }); }
  function onNegocioChange(value: string) { updateFilters({ ...filtersRef.current, negocio: value === "Alugar" ? "Alugar" : "Comprar" }); }
  function onValorChange(value: string) {
    const option = valorOptions.find(v => v.label === value)!;
    updateFilters({ ...filtersRef.current, valorMinimo: option.valorMinimo, valorMaximo: option.valorMaximo });
  }
  function onSuitesChange(value: string) { updateFilters({ ...filtersRef.current, suitesMinimas: suitesOptions.find(v => v.label === value)!.value }); }
  function onOrderChange(value: string) { updateFilters({ ...filtersRef.current, order: value as ImovelSearchFilters["order"] }); }
  function onMobiliadoChange(checked: boolean) { updateFilters({ ...filtersRef.current, mobiliado: checked ? true : null }); }
  function limparBusca() { updateFilters({ negocio: filtersRef.current.negocio ?? initialNegocio, order: "relevancia" }); }

  async function carregarMais() {
    if (!hasMore || loadingMoreRef.current || aiBusyRef.current || manualBusyRef.current) return;
    loadingMoreRef.current = true;
    setIsLoadingMore(true);
    try { await runSearch(filtersRef.current, { page: page + 1, append: true }); }
    catch { setAiNote("Não foi possível carregar mais imóveis. Tente novamente."); }
    finally { loadingMoreRef.current = false; setIsLoadingMore(false); }
  }
  async function runNaturalSearch(query = naturalQuery) {
    const trimmed = query.trim();
    if (!trimmed || aiBusyRef.current || manualBusyRef.current || loadingMoreRef.current) return;
    if (trimmed.length > 500) { setAiNote("Use até 500 caracteres para descrever sua busca."); return; }
    aiBusyRef.current = true;
    ++requestSequence.current;
    setIsAiSearching(true);
    setAiNote("");
    const previous = filtersRef.current;
    try {
      const response = await fetch(crmPreview ? "/preview/crm/api/ai" : "/api/imoveis/ai", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: trimmed, state: { ...previous, mapSelection: undefined } }),
      });
      const data = await response.json();
      if (!response.ok || !data.ok || !data.filters) {
        setAiNote(data.message ?? "Busca inteligente indisponível. Seus filtros foram mantidos.");
        return;
      }
      const filters: ImovelSearchFilters = { ...data.filters, order: previous.order, mapSelection: previous.mapSelection };
      if (!await runSearch(filters)) return;
      if (!crmPreview) trackGoogleEvent("ai_search_used");
      saveFilters(filters);
      setHasAiSearched(true);
      const naoInterpretado = Array.isArray(data.naoInterpretado) ? data.naoInterpretado.filter((v: unknown): v is string => typeof v === "string") : [];
      setAiInterpretationNotice(naoInterpretado.length ? { interpreted: describeAiFilters(filters), naoInterpretado } : null);
    } catch {
      setAiNote("Não foi possível concluir a busca. Seus filtros foram mantidos; tente novamente.");
    } finally {
      aiBusyRef.current = false;
      setIsAiSearching(false);
    }
  }

  useEffect(() => {
    if (initialNaturalQueryHandled.current || !initialNaturalQuery?.trim()) return;
    initialNaturalQueryHandled.current = true;
    setNaturalQuery(initialNaturalQuery);
    void runNaturalSearch(initialNaturalQuery);
  }, [initialNaturalQuery]);

  return (
    <main className="bg-offwhite text-navy">
      <section className="pt-20 md:pt-24">
        <div className="site-container mb-5 md:mb-6">
          <p className="mb-2 text-detail text-navy">Início / Imóveis / {currentFilters.negocio === "Alugar" ? "Alugar" : "Comprar"}</p>
          <h1 className="mb-2 max-w-[900px] text-[28px] font-light leading-[1.1] text-navy md:text-[40px]">
            Imóveis de Alto Padrão {currentFilters.negocio === "Alugar" ? "para Alugar" : "à Venda"} em Londrina
          </h1>
          <p className="max-w-[900px] text-sm leading-relaxed text-navy">
            Seleção curada de casas, apartamentos e coberturas nos bairros mais valorizados da cidade — Gleba Palhano, Bela Suíça, Aurora, Nova Prochet, Jardim Higienópolis e Terra Bonita.
          </p>
        </div>
      </section>

      <IntelligentSearchPanel
        query={naturalQuery}
        onQueryChange={setNaturalQuery}
        onSearch={(query) => { void runNaturalSearch(query); }}
        busy={busy}
        interpreting={isAiSearching}
        refined={hasAiSearched}
        criteria={describeAiFilters(currentFilters)}
        message={aiNote}
      />
      <p className="sr-only" role="status" aria-live="polite" aria-atomic="true">
        {aiNote || (isAiSearching ? "Interpretando sua busca e consultando imóveis." : busy ? "Atualizando imóveis." : `${total} imóveis encontrados.`)}
      </p>

      <div className="border-y border-navy/10">
        <fieldset id="filtros" disabled={busy} aria-label="Filtros rápidos" aria-busy={busy} className="site-container min-w-0 scroll-mt-24 py-5">
          <p className="mb-3 text-xs font-medium text-navy/65">Filtros rápidos</p>
          <div className="grid min-w-0 grid-cols-2 items-center gap-3 md:grid-cols-4 md:gap-4 xl:grid-cols-[minmax(120px,1fr)_minmax(110px,0.8fr)_minmax(170px,1.4fr)_minmax(160px,1.2fr)_auto]">
          <PillSelect label="Tipo" onChange={onTipoChange} options={tipoOptions} value={tipo} />
          <PillSelect label="Negócio" onChange={onNegocioChange} options={[...NEGOCIO_OPTIONS]} value={negocio} />
          <PillSelect label="Localização" onChange={onBairroChange} options={bairroOptions} value={bairro} />
          <PillSelect label="Valor" onChange={onValorChange} options={valorOptions.map((item) => item.label)} value={valor} />
          <div className="col-span-2 grid min-w-0 grid-cols-[minmax(0,1fr)_auto] items-center gap-3 min-[360px]:flex md:col-span-4 md:justify-end xl:col-span-1">
          <button type="button" aria-expanded={moreFiltersOpen} aria-controls="secondary-property-filters"
            onClick={() => setMoreFiltersOpen(open => !open)}
            className="nav-focus col-span-2 flex min-h-11 shrink-0 items-center gap-2 rounded-lg px-1 text-sm text-navy transition-colors hover:text-terra disabled:opacity-50">
            <IconFiltros />
            <span>Mais filtros{secondaryFilterCount > 0 ? ` (${secondaryFilterCount})` : ""}</span>
            <span aria-hidden="true" className={`text-xs transition-transform motion-reduce:transition-none ${moreFiltersOpen ? "rotate-180" : ""}`}>▾</span>
          </button>
          <button
            className="nav-focus h-11 min-w-[88px] rounded-lg bg-navy px-5 text-sm font-medium text-white transition-colors hover:bg-terra disabled:opacity-60 min-[360px]:ml-auto md:ml-0"
            onClick={() => updateFilters(filtersRef.current)}
            type="button"
          >
            {busy ? "Buscando..." : "Buscar"}
          </button>

            <button aria-label="Salva busca" title="Salva busca" disabled={busy || crmPreview} onClick={() => setSavedSearchFilters({ ...filtersRef.current })} className="nav-focus flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-navy/15 text-navy transition-colors hover:border-terra hover:text-terra disabled:opacity-50" type="button">
              <IconSalvar />
            </button>
          </div>
          </div>
          <div id="secondary-property-filters" hidden={!moreFiltersOpen}>
            <div className="mt-5 grid min-w-0 grid-cols-1 items-center gap-4 border-t border-navy/10 pt-5 sm:grid-cols-2 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)]">
              {condominios.length > 0 || currentFilters.condominio ? (
                <PillSelect label="Condomínio" onChange={onCondominioChange} options={condominioOptions} value={condominio} />
              ) : null}
              <PillSelect label="Suítes" onChange={onSuitesChange} options={suitesOptions.map((item) => item.label)} value={suites} />
              <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm text-navy">
                <input checked={currentFilters.mobiliado === true} className="h-4 w-4 cursor-pointer accent-terra"
                  onChange={(event) => onMobiliadoChange(event.target.checked)} type="checkbox" />
                Mobiliado
              </label>
            </div>
          </div>
        </fieldset>
      </div>

      <section aria-busy={busy} className="site-container py-5 md:py-6">
        {currentFilters.mapSelection && total === 0 && <p role="status" className="mb-4 text-sm text-navy">Nenhum imóvel disponível nesta seleção. O catálogo pode ter sido atualizado. <Link className="underline" href="/#property-map-title">Selecionar novamente no mapa</Link></p>}
        <p className="mb-3 text-sm leading-relaxed text-navy"><span className="font-medium">Sua seleção: </span>{describeAiFilters(currentFilters).join(" · ")}</p>
        <button type="button" onClick={limparBusca} disabled={busy} className="mb-4 text-detail text-terra underline disabled:opacity-60">Limpar filtros</button>
        {aiInterpretationNotice ? (
          <div className="mb-5 border border-navy/10 bg-white px-4 py-3 text-copy leading-relaxed text-navy">
            Filtramos por:{" "}
            <span className="font-medium">
              {aiInterpretationNotice.interpreted.length > 0
                ? aiInterpretationNotice.interpreted.join(", ")
                : "filtros disponíveis"}
            </span>
            . Não conseguimos filtrar automaticamente por:{" "}
            <span className="font-medium">
              {aiInterpretationNotice.naoInterpretado.join(", ")}
            </span>{" "}
            — verifique os detalhes de cada imóvel.
          </div>
        ) : null}
        <div className="mb-7 flex flex-col items-start justify-between gap-2.5 border-b border-navy/10 pb-5 md:mb-10 md:flex-row md:items-baseline md:gap-0">
          <h2 className="text-lg font-medium text-navy md:text-xl">
            Resultados da busca{" "}
            <span className="text-sm font-normal text-navy">
              {total} imóveis encontrados
            </span>
          </h2>
          <div className="flex items-center gap-2">
            <label className="text-detail text-navy" htmlFor="ordenar-imoveis">
              Ordenar por
            </label>
            <select
              className="cursor-pointer border-0 bg-transparent text-detail font-medium text-navy outline-none"
              id="ordenar-imoveis"
              disabled={busy}
              onChange={(event) => onOrderChange(event.target.value)}
              value={order}
            >
              <option value="relevancia">Relevância</option>
              <option value="maior_valor">Maior valor</option>
              <option value="menor_valor">Menor valor</option>
              <option value="mais_recentes">Mais recentes</option>
            </select>
          </div>
        </div>

        {imoveis.length > 0 ? (
          <div className="grid grid-cols-1 gap-9 md:grid-cols-3 md:gap-10">
            {imoveis.map((imovel) => (
              <ListingCard imovel={imovel} negocio={negocio} key={imovel.slug} />
            ))}
          </div>
        ) : busy ? (
          <p className="py-12 text-center text-sm text-navy">Buscando imóveis para você...</p>
        ) : (
          <div className="px-5 py-12 text-center">
            <p className="mb-4 text-[15px] text-navy">
              Nenhum imóvel encontrado com esses critérios.
            </p>
            <p className="mx-auto mb-5 max-w-md text-sm leading-relaxed text-navy">
              Uma faixa de valor maior ou outros bairros podem trazer novas opções.
            </p>
            <button className="mx-auto mb-4 block py-3 text-sm font-medium text-terra underline underline-offset-4" type="button" onClick={() => {
              document.getElementById("busca-inteligente")?.scrollIntoView({ block: "start" });
              document.getElementById("intelligent-search-query")?.focus({ preventScroll: true });
            }}>
              Refinar minha busca
            </button>
            <button
              className="border border-navy bg-transparent px-7 py-3 text-caption uppercase tracking-[0.2em] text-navy transition hover:bg-navy hover:text-white"
              onClick={limparBusca}
              disabled={busy}
              type="button"
            >
              Ver todos os imóveis
            </button>
          </div>
        )}

        {hasMore ? (
          <div className="mt-10 flex justify-center md:mt-16">
            <button
              className="border border-navy bg-transparent px-9 py-3.5 text-caption uppercase tracking-[0.2em] text-navy transition hover:bg-navy hover:text-white disabled:cursor-wait disabled:opacity-60"
              disabled={isLoadingMore || isAiSearching || isPending}
              onClick={carregarMais}
              type="button"
            >
              {isLoadingMore ? "Carregando..." : "Carregar mais imóveis"}
            </button>
          </div>
        ) : null}
      </section>
      {savedSearchFilters && <SaveSearchDialog filters={savedSearchFilters} onClose={() => setSavedSearchFilters(null)} />}
    </main>
  );
}
