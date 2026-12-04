"use server";

import { putProductionBlob as put } from "@/lib/blob-access";
import { revalidatePath, revalidateTag } from "next/cache";
import { redirect } from "next/navigation";
import { getCurrentAdminUser } from "@/lib/admin/auth";
import { getPool } from "@/lib/db";
import { parseEditorialForm } from "@/lib/lancamento-content";
import { ensureLaunchLpSchema } from "@/lib/admin/lancamento-lps";
import { requireProductionEffect } from "@/lib/runtime-policy";

const MAX_IMAGE_SIZE = 5 * 1024 * 1024;
const MAX_IMAGES = 8;

export type SaveLancamentoState = {
  error?: string;
};

type GalleryItem = {
  url: string;
  alt: string;
  principal: boolean;
  position: string;
};

function slugify(value: string) {
  return value
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function stringValue(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

function textLines(value: string | null) {
  if (!value) return [];
  return value
    .split(/\r?\n|;/)
    .map((item) => item.replace(/^[*\-\u2022]\s*/, "").trim())
    .filter(Boolean);
}

function normalizePosition(value: string | null) {
  const allowed = new Set([
    "left top",
    "center top",
    "right top",
    "left center",
    "center center",
    "right center",
    "left bottom",
    "center bottom",
    "right bottom",
  ]);

  return value && allowed.has(value) ? value : "center center";
}

function parseGalleryLines(value: string | null, nome: string): GalleryItem[] {
  if (!value) return [];

  try {
    const parsed = JSON.parse(value);
    if (Array.isArray(parsed)) {
      return parsed
        .map((item, index) => {
          if (!item || typeof item !== "object") return null;
          const record = item as Record<string, unknown>;
          const url = typeof record.url === "string" ? record.url : "";
          const alt = typeof record.alt === "string" ? record.alt : "";
          const position = typeof record.position === "string" ? record.position : null;

          return {
            url,
            alt: alt || `${nome} - foto ${index + 1}`,
            principal: record.principal === true || index === 0,
            position: normalizePosition(position),
          };
        })
        .filter(
          (item): item is GalleryItem =>
            Boolean(item?.url.startsWith("http") || item?.url.startsWith("/"))
        );
    }
  } catch {
    // Mantém compatibilidade com o formato antigo "url | alt".
  }

  return value
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line, index) => {
      const [url, alt, position] = line.split("|").map((part) => part.trim());
      return {
        url,
        alt: alt || `${nome} - foto ${index + 1}`,
        principal: index === 0,
        position: normalizePosition(position),
      };
    })
    .filter((item) => item.url.startsWith("http") || item.url.startsWith("/"));
}

function parseCover(value: string | null, nome: string): GalleryItem | null {
  if (value) {
    try {
      const parsed = JSON.parse(value);
      if (parsed && !Array.isArray(parsed) && typeof parsed === "object") {
        const [cover] = parseGalleryLines(JSON.stringify([parsed]), nome);
        return cover ?? null;
      }
    } catch { /* Preserve support for the legacy URL | description format. */ }
  }
  const [cover] = parseGalleryLines(value, nome);
  return cover ?? null;
}

function blobErrorMessage(error: unknown) {
  if (!(error instanceof Error) || !error.message) {
    return "";
  }

  return ` Detalhe do Blob: ${error.message.replace(
    /vercel_blob_rw_[A-Za-z0-9_-]+/g,
    "[token oculto]"
  )}`;
}

function publicBlobImageUrl(blobUrl: string) {
  return `/api/blob-image?url=${encodeURIComponent(blobUrl)}`;
}

async function uploadImages(
  files: FormDataEntryValue[],
  nome: string,
  positions: FormDataEntryValue[]
) {
  const images = files.filter((file): file is File => file instanceof File && file.size > 0);
  const token = process.env.BLOB_READ_WRITE_TOKEN;

  if (images.length > 0 && !token) {
    throw new Error(
      "BLOB_READ_WRITE_TOKEN não está disponível no ambiente de produção usado por este deploy."
    );
  }

  if (images.length > MAX_IMAGES) {
    throw new Error(`Envie no máximo ${MAX_IMAGES} imagens por vez.`);
  }

  const uploaded: GalleryItem[] = [];
  for (const [index, image] of images.entries()) {
    if (!image.type.startsWith("image/")) {
      throw new Error("Todos os arquivos enviados precisam ser imagens.");
    }

    if (image.size > MAX_IMAGE_SIZE) {
      throw new Error(
        `A imagem "${image.name}" excedeu o tamanho limite de ${Math.round(
          MAX_IMAGE_SIZE / (1024 * 1024)
        )} MB.`
      );
    }

    const safeName = slugify(image.name.replace(/\.[^.]+$/, "")) || `imagem-${index + 1}`;
    const extension = image.name.match(/\.[a-z0-9]+$/i)?.[0]?.toLowerCase() ?? "";
    try {
      const blob = await put(`lancamentos/${slugify(nome)}/${safeName}${extension}`, image, {
        access: "private",
        addRandomSuffix: true,
        token,
      });

      uploaded.push({
        url: publicBlobImageUrl(blob.url),
        alt: `${nome} - foto ${index + 1}`,
        principal: false,
        position: normalizePosition(
          typeof positions[index] === "string" ? positions[index] : null
        ),
      });
    } catch (error) {
      console.error("Falha no upload para Vercel Blob", error);
      throw new Error(
        `Não foi possível enviar as imagens para o Vercel Blob. Confira o BLOB_READ_WRITE_TOKEN no projeto de produção correto.${blobErrorMessage(error)}`
      );
    }
  }

  return uploaded;
}

async function requireEditor() {
  requireProductionEffect();
  const user = await getCurrentAdminUser();
  if (!user) redirect("/admin/login");
  await ensureLaunchLpSchema();
  return user;
}

function buildRaw(formData: FormData, capa: GalleryItem | null, galeria: GalleryItem[]) {
  return {
    ...parseEditorialForm(formData),
    status: stringValue(formData, "status"),
    construtoraNome: stringValue(formData, "construtora_nome"),
    construtoraLogo: parseCover(
      stringValue(formData, "construtora_logo_final"),
      stringValue(formData, "construtora_nome") ?? "Construtora"
    ),
    entrega: stringValue(formData, "entrega"),
    faixa: stringValue(formData, "faixa"),
    metragens: stringValue(formData, "metragens"),
    unidades: stringValue(formData, "unidades"),
    endereco: stringValue(formData, "endereco"),
    latitude: stringValue(formData, "latitude"),
    longitude: stringValue(formData, "longitude"),
    descricao: stringValue(formData, "descricao"),
    descricao2: stringValue(formData, "descricao2"),
    diferenciais: textLines(stringValue(formData, "diferenciais")),
    capa,
    galeria,
  };
}

function errorState(error: unknown): SaveLancamentoState {
  if (error instanceof Error && error.message) {
    return { error: error.message };
  }

  return {
    error:
      "Não foi possível salvar o lançamento agora. Confira os campos e tente novamente.",
  };
}

export async function saveLancamentoAction(
  _previousState: SaveLancamentoState,
  formData: FormData
): Promise<SaveLancamentoState> {
  await requireEditor();

  const id = stringValue(formData, "id");
  const nome = stringValue(formData, "nome");
  if (!nome) return { error: "Informe o nome do lançamento." };

  const slug = slugify(stringValue(formData, "slug") ?? nome);
  if (!slug) return { error: "Informe um slug válido para o lançamento." };
  const intent = formData.get("publication");
  const publishing = intent === "publish" || (intent == null && formData.get("ativo") === "on");
  if (publishing && formData.get("revisado") !== "on") return { error: "Confirme a revisão editorial antes de publicar." };
  if (publishing && (!stringValue(formData, "bairro_nome") || !stringValue(formData, "descricao"))) return { error: "Informe bairro e descrição antes de publicar." };

  try {
    parseEditorialForm(formData);
    const existingCover = parseCover(stringValue(formData, "capa_existente"), nome);
    const uploadedCover = await uploadImages(
      formData.getAll("capa"),
      nome,
      formData.getAll("capa_alinhamento")
    );
    const capa = uploadedCover[0] ?? existingCover ?? null;
    if (publishing && !capa) return { error: "Escolha uma imagem de capa antes de publicar." };

    const existingBuilderLogo = parseCover(
      stringValue(formData, "construtora_logo_existente"),
      nome
    );
    const uploadedBuilderLogo = await uploadImages(
      formData.getAll("construtora_logo"),
      nome,
      []
    );
    const construtoraNome = stringValue(formData, "construtora_nome");
    const construtoraLogo = uploadedBuilderLogo[0] ?? existingBuilderLogo ?? null;
    formData.set(
      "construtora_logo_final",
      construtoraLogo
        ? JSON.stringify([
            {
              ...construtoraLogo,
              alt: construtoraNome
                ? `Logo ${construtoraNome}`
                : construtoraLogo.alt || "Logo da construtora",
            },
          ])
        : ""
    );

    const existingGallery = parseGalleryLines(stringValue(formData, "galeria_existente"), nome);
    const uploadedGallery = await uploadImages(
      formData.getAll("galeria"),
      nome,
      formData.getAll("galeria_alinhamento")
    );
    const galeria = [...existingGallery, ...uploadedGallery].map((item, index) => ({
      ...item,
      principal: index === 0,
      position: normalizePosition(item.position),
    }));
    const raw = buildRaw(formData, capa, galeria);

    const values = [
      stringValue(formData, "kenlo_codigo"),
      nome,
      slug,
      stringValue(formData, "bairro_nome"),
      stringValue(formData, "cidade") ?? "Londrina",
      stringValue(formData, "estado") ?? "PR",
      stringValue(formData, "imovel_id"),
      JSON.stringify(raw),
      publishing,
    ];

    if (id) {
      await getPool().query(
        `
          update lancamento_lps
          set kenlo_codigo = $1,
            nome = $2,
            slug = $3,
            bairro_nome = $4,
            cidade = $5,
            estado = $6,
            imovel_id = nullif($7, '')::uuid,
            raw = coalesce(raw, '{}'::jsonb) || $8::jsonb,
            ativo = $9,
            updated_at = now()
          where id = $10
        `,
        [...values, id]
      );
    } else {
      await getPool().query(
        `
          insert into lancamento_lps (
            kenlo_codigo, nome, slug, bairro_nome, cidade, estado,
            imovel_id, raw, ativo, last_seen_at
          )
          values ($1, $2, $3, $4, $5, $6, nullif($7, '')::uuid, $8::jsonb, $9, now())
        `,
        values
      );
    }

    revalidatePath("/", "layout");
    revalidateTag("launch-navigation");
    revalidatePath("/sitemap.xml");
    revalidatePath("/lancamentos/[slug]", "page");
    revalidatePath("/admin/lancamentos");
  } catch (error) {
    console.error("Erro ao salvar lançamento", error);
    return errorState(error);
  }

  redirect("/admin/lancamentos?ok=1");
}

export async function publishSavedLancamentoAction(_state: SaveLancamentoState, formData: FormData): Promise<SaveLancamentoState> {
  await requireEditor();
  const id = stringValue(formData, "id");
  if (!id) return { error: "Lançamento não identificado. Atualize a página." };
  try {
    const { rows } = await getPool().query(
      `update lancamento_lps set ativo = true, updated_at = now()
       where id = $1 and length(trim(nome)) > 0 and length(trim(slug)) > 0
       and length(trim(coalesce(bairro_nome, ''))) > 0
       and length(trim(coalesce(raw->>'descricao', ''))) > 0
       and (coalesce(raw->'capa'->>'url', raw->'capa'->0->>'url', '') like '/%'
         or coalesce(raw->'capa'->>'url', raw->'capa'->0->>'url', '') like 'http%')
       returning id`, [id]
    );
    if (!rows.length) {
      const result = await getPool().query("select nome, slug, bairro_nome, raw from lancamento_lps where id = $1", [id]);
      const saved = result.rows[0];
      if (!saved) return { error: "Lançamento não encontrado. Atualize a lista e tente novamente." };
      const missing = [];
      if (!saved.nome?.trim()) missing.push("nome");
      if (!saved.slug?.trim()) missing.push("endereço da LP (slug)");
      if (!saved.bairro_nome?.trim()) missing.push("bairro");
      if (!saved.raw?.descricao?.trim()) missing.push("descrição (Sobre)");
      if (!parseCover(JSON.stringify(saved.raw?.capa ?? null), saved.nome ?? "")) missing.push("imagem de capa");
      return { error: missing.length ? `Falta preencher: ${missing.join(", ")}. Abra Editar, complete esses campos e salve antes de publicar.` : "O cadastro mudou durante a publicação. Tente novamente." };
    }
    revalidatePath("/", "layout");
    revalidateTag("launch-navigation");
    revalidateTag("home-banners");
    revalidatePath("/sitemap.xml");
    revalidatePath("/lancamentos/[slug]", "page");
    revalidatePath("/admin/lancamentos");
    revalidatePath("/admin/banners");
  } catch {
    return { error: "Não foi possível publicar agora. Tente novamente." };
  }
  redirect("/admin/lancamentos?ok=publicado");
}

export async function deleteLancamentoAction(formData: FormData) {
  await requireEditor();

  const id = stringValue(formData, "id");
  if (!id) redirect("/admin/lancamentos?erro=excluir");

  await getPool().query(
    `
      update lancamento_lps
      set ativo = false,
        updated_at = now()
      where id = $1
    `,
    [id]
  );

  revalidatePath("/", "layout");
  revalidateTag("launch-navigation");
  revalidatePath("/lancamentos/[slug]", "page");
  revalidatePath("/sitemap.xml");
  revalidatePath("/admin/lancamentos");
  redirect("/admin/lancamentos?ok=excluido");
}
