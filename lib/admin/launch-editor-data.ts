import "server-only";
import { getPool } from "@/lib/db";
import { normalizeLancamentoContent, type LancamentoContent } from "@/lib/lancamento-content";
export type LancamentoAdmin = LancamentoContent & {
  id: string;
  kenloCodigo: string | null;
  nome: string;
  slug: string;
  bairroNome: string | null;
  cidade: string;
  estado: string;
  imovelId: string | null;
  ativo: boolean;
  status: string | null;
  construtoraNome: string | null;
  construtoraLogo: { url: string; alt?: string; position?: string } | null;
  entrega: string | null;
  faixa: string | null;
  metragens: string | null;
  unidades: string | null;
  endereco: string | null;
  latitude: string | null;
  longitude: string | null;
  descricao: string | null;
  descricao2: string | null;
  diferenciais: string[];
  capa: { url: string; alt?: string; position?: string } | null;
  galeria: Array<{ url: string; alt?: string; position?: string }>;
  updatedAt: Date;
};

function rawString(raw: Record<string, unknown>, key: string) {
  const value = raw[key];
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

function rawArray(raw: Record<string, unknown>, key: string) {
  const value = raw[key];
  if (!Array.isArray(value)) return [];
  return value.map(String).map((item) => item.trim()).filter(Boolean);
}

function rawGallery(raw: Record<string, unknown>) {
  const value = raw.galeria;
  if (!Array.isArray(value)) return [];

  return value
    .map((item) => {
      if (!item || typeof item !== "object") return null;
      const record = item as Record<string, unknown>;
      return {
        url: typeof record.url === "string" ? record.url : "",
        alt: typeof record.alt === "string" ? record.alt : "",
        position: typeof record.position === "string" ? record.position : "center center",
      };
    })
    .filter((item): item is { url: string; alt: string; position: string } => Boolean(item?.url));
}

function rawCover(raw: Record<string, unknown>) {
  const coverValue = raw.capa;
  const [cover] = rawGallery({
    galeria: Array.isArray(coverValue) ? coverValue : coverValue ? [coverValue] : [],
  });
  return cover ?? null;
}

function mapLancamento(row: Record<string, any>): LancamentoAdmin {
  const raw = (row.raw && typeof row.raw === "object" ? row.raw : {}) as Record<string, unknown>;

  return {
    ...normalizeLancamentoContent(raw),
    id: row.id,
    kenloCodigo: row.kenlo_codigo,
    nome: row.nome,
    slug: row.slug,
    bairroNome: row.bairro_nome,
    cidade: row.cidade ?? "Londrina",
    estado: row.estado ?? "PR",
    imovelId: row.imovel_id,
    ativo: row.ativo,
    status: rawString(raw, "status"),
    construtoraNome: rawString(raw, "construtoraNome"),
    construtoraLogo: rawCover({ capa: raw.construtoraLogo }),
    entrega: rawString(raw, "entrega"),
    faixa: rawString(raw, "faixa"),
    metragens: rawString(raw, "metragens"),
    unidades: rawString(raw, "unidades"),
    endereco: rawString(raw, "endereco"),
    latitude: rawString(raw, "latitude"),
    longitude: rawString(raw, "longitude"),
    descricao: rawString(raw, "descricao"),
    descricao2: rawString(raw, "descricao2"),
    diferenciais: rawArray(raw, "diferenciais"),
    capa: rawCover(raw),
    galeria: rawGallery(raw),
    updatedAt: row.updated_at,
  };
}

export async function getLancamentosData(editId?: string) {
  const pool = getPool();
  const [listResult, editResult] = await Promise.all([
    pool.query(`
      select id, kenlo_codigo, nome, slug, bairro_nome, cidade, estado,
        imovel_id, raw, ativo, updated_at
      from lancamento_lps
      order by ativo desc, updated_at desc nulls last, nome
    `),
    editId
      ? pool.query(
          `
            select id, kenlo_codigo, nome, slug, bairro_nome, cidade, estado,
              imovel_id, raw, ativo, updated_at
            from lancamento_lps
            where id = $1
            limit 1
          `,
          [editId]
        )
      : Promise.resolve({ rows: [] }),
  ]);

  return {
    lancamentos: listResult.rows.map(mapLancamento),
    editar: editResult.rows[0] ? mapLancamento(editResult.rows[0]) : null,
  };
}

