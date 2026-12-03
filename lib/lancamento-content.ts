import { normalizeHeroSettings, type LancamentoHeroSettings } from "./lancamento-hero";
/** Editorial contract shared by import, review and the public LP. No inferred stock. */
export type Tipologia = { nome: string; metragem: string; quantidade: string };
export type Pergunta = { pergunta: string; resposta: string };
export type LancamentoContent = {
  hero: LancamentoHeroSettings;
  subtitulo: string;
  areasComuns: string[];
  tipologias: Tipologia[];
  perguntas: Pergunta[];
  localizacaoTexto: string;
  observacaoAreas: string;
  bookNome: string;
  pendencias: string[];
};

const text = (value: unknown, limit = 4000) => typeof value === "string" ? value.trim().slice(0, limit) : "";
const record = (value: unknown): Record<string, unknown> => value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : {};
const list = (value: unknown) => Array.isArray(value) ? value.slice(0, 40) : [];
export function normalizeLancamentoContent(value: unknown): LancamentoContent {
  const raw = record(value);
  return {
    hero: normalizeHeroSettings(raw.hero),
    subtitulo: text(raw.subtitulo, 350),
    areasComuns: list(raw.areasComuns).map(v => text(v, 150)).filter(Boolean),
    tipologias: list(raw.tipologias).map(value => {
      const item = record(value);
      return { nome: text(item.nome, 100), metragem: text(item.metragem, 100), quantidade: text(item.quantidade, 100) };
    }).filter(item => item.nome && item.metragem),
    perguntas: list(raw.perguntas).map(value => {
      const item = record(value);
      return { pergunta: text(item.pergunta, 250), resposta: text(item.resposta, 1500) };
    }).filter(item => item.pergunta && item.resposta),
    localizacaoTexto: text(raw.localizacaoTexto),
    observacaoAreas: text(raw.observacaoAreas, 500),
    bookNome: text(raw.bookNome, 250),
    pendencias: list(raw.pendencias).map(v => text(v, 500)).filter(Boolean),
  };
}

export function parseEditorialForm(form: FormData): LancamentoContent {
  const rows = (key: string) => String(form.get(key) ?? "").split(/\r?\n/).map(v => v.trim()).filter(Boolean);
  const tipologias = rows("tipologias").map(line => {
    const [nome, metragem, quantidade = ""] = line.split("|").map(v => v.trim());
    if (!nome || !metragem) throw new Error("Cada tipologia deve conter nome | metragem | quantidade no projeto (opcional).");
    return { nome, metragem, quantidade };
  });
  const perguntas = rows("perguntas").map(line => {
    const separator = line.indexOf("|");
    if (separator < 1 || !line.slice(separator + 1).trim()) throw new Error("Cada pergunta deve conter pergunta | resposta.");
    return { pergunta: line.slice(0, separator), resposta: line.slice(separator + 1) };
  });
  return normalizeLancamentoContent({
    hero: {
      imageSource: form.get("hero_image_source"),
      alignment: form.get("hero_alignment"), textColor: form.get("hero_text_color"), overlay: form.get("hero_overlay"),
      desktopX: form.get("hero_desktop_x"), desktopY: form.get("hero_desktop_y"),
      mobileX: form.get("hero_mobile_x"), mobileY: form.get("hero_mobile_y"),
    },
    subtitulo: form.get("subtitulo"), areasComuns: rows("areas_comuns"), tipologias, perguntas,
    localizacaoTexto: form.get("localizacao_texto"), observacaoAreas: form.get("observacao_areas"),
    bookNome: form.get("book_nome"), pendencias: rows("pendencias"),
  });
}

export const bookFields = ["nome", "bairroNome", "cidade", "estado", "status", "construtoraNome", "metragens", "unidades", "descricao", "descricao2", "endereco", "entrega", "subtitulo", "localizacaoTexto", "observacaoAreas"] as const;
export type BookDraft = Record<typeof bookFields[number], string> & LancamentoContent & { diferenciais: string[] };
const stringSchema = { type: "string" };
const arraySchema = { type: "array", items: stringSchema };
function objectSchema(properties: Record<string, unknown>) {
  return { type: "object", additionalProperties: false, properties, required: Object.keys(properties) };
}
export const bookExtractionSchema = objectSchema({
  ...Object.fromEntries(bookFields.map(key => [key, stringSchema])),
  diferenciais: arraySchema, areasComuns: arraySchema, pendencias: arraySchema,
  tipologias: { type: "array", items: objectSchema({ nome: stringSchema, metragem: stringSchema, quantidade: stringSchema }) },
  perguntas: { type: "array", items: objectSchema({ pergunta: stringSchema, resposta: stringSchema }) },
});
export function normalizeBookDraft(value: unknown): BookDraft {
  const raw = record(value);
  return {
    ...Object.fromEntries(bookFields.map(key => [key, text(raw[key])])) as Record<typeof bookFields[number], string>,
    ...normalizeLancamentoContent(raw),
    diferenciais: list(raw.diferenciais).map(v => text(v, 250)).filter(Boolean),
  };
}
