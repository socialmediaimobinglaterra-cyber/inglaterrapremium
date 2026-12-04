"use client";

import { useActionState, useEffect, useMemo, useRef, useState } from "react";
import { saveLancamentoAction } from "@/app/admin/lancamentos/actions";
import { parseEditorialForm, type LancamentoContent } from "@/lib/lancamento-content";
import type { LancamentoDetail } from "@/lib/queries/lancamentos";
import { LocalLaunchPreview } from "./LocalLaunchPreview";
import Link from "next/link";
import { EditorialRows } from "./EditorialRows";
import { HeroEditor } from "./HeroEditor";
import { MediaDropZone } from "./MediaDropZone";
import { UnsavedChanges } from "./UnsavedChanges";

export type LancamentoFormData = Partial<LancamentoContent> & {
  id?: string;
  kenloCodigo?: string | null;
  nome?: string | null;
  slug?: string | null;
  bairroNome?: string | null;
  cidade?: string | null;
  estado?: string | null;
  imovelId?: string | null;
  ativo?: boolean;
  status?: string | null;
  construtoraNome?: string | null;
  construtoraLogo?: { url: string; alt?: string; position?: string } | null;
  entrega?: string | null;
  faixa?: string | null;
  metragens?: string | null;
  unidades?: string | null;
  endereco?: string | null;
  latitude?: string | null;
  longitude?: string | null;
  descricao?: string | null;
  descricao2?: string | null;
  diferenciais?: string[];
  capa?: { url: string; alt?: string; position?: string } | null;
  galeria?: Array<{ url: string; alt?: string; position?: string }>;
};

type SelectedImage = {
  id: string;
  file: File;
  previewUrl: string;
  position: ImagePosition;
};

type ImagePosition =
  | "left top"
  | "center top"
  | "right top"
  | "left center"
  | "center center"
  | "right center"
  | "left bottom"
  | "center bottom"
  | "right bottom";

type EditableImage = {
  url: string;
  alt?: string;
  position?: string;
};

const MAX_IMAGE_SIZE = 5 * 1024 * 1024;

const imagePositions: Array<{ value: ImagePosition; label: string }> = [
  { value: "left top", label: "TL" },
  { value: "center top", label: "TC" },
  { value: "right top", label: "TR" },
  { value: "left center", label: "CL" },
  { value: "center center", label: "C" },
  { value: "right center", label: "CR" },
  { value: "left bottom", label: "BL" },
  { value: "center bottom", label: "BC" },
  { value: "right bottom", label: "BR" },
];

function slugify(value: string) {
  return value
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function Field({
  label,
  name,
  defaultValue,
  required = false,
}: {
  label: string;
  name: string;
  defaultValue?: string | null;
  required?: boolean;
}) {
  const [value, setValue] = useState(defaultValue ?? "");
  useEffect(()=>setValue(defaultValue ?? ""),[defaultValue]);
  return (
    <label className="block">
      <span className="mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.18em] text-sand">
        {label}
      </span>
      <input
        className="w-full border border-navy/15 bg-offwhite px-3 py-2.5 text-sm text-navy outline-none focus:border-terra"
        value={value}
        onChange={event => setValue(event.target.value)}
        name={name}
        required={required}
      />
    </label>
  );
}

function TextArea({
  label,
  name,
  defaultValue,
  rows = 4,
}: {
  label: string;
  name: string;
  defaultValue?: string | null;
  rows?: number;
}) {
  const [value, setValue] = useState(defaultValue ?? "");
  useEffect(()=>setValue(defaultValue ?? ""),[defaultValue]);
  return (
    <label className="block">
      <span className="mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.18em] text-sand">
        {label}
      </span>
      <textarea
        className="w-full resize-y border border-navy/15 bg-offwhite px-3 py-2.5 text-sm text-navy outline-none focus:border-terra"
        value={value}
        onChange={event => setValue(event.target.value)}
        name={name}
        rows={rows}
      />
    </label>
  );
}

function formatBytes(value: number) {
  if (value < 1024 * 1024) return `${Math.round(value / 1024)} KB`;
  return `${(value / (1024 * 1024)).toFixed(1).replace(".", ",")} MB`;
}

function normalizePosition(value?: string | null): ImagePosition {
  return imagePositions.some((item) => item.value === value)
    ? (value as ImagePosition)
    : "center center";
}

function ImageAlignmentGrid({
  name,
  value,
  onChange,
}: {
  name?: string;
  value: ImagePosition;
  onChange: (value: ImagePosition) => void;
}) {
  return (
    <div>
      {name ? <input name={name} type="hidden" value={value} /> : null}
      <span className="mb-1.5 block text-[9px] font-semibold uppercase tracking-[0.16em] text-sand">
        Alinhamento
      </span>
      <div className="grid w-[94px] grid-cols-3 gap-1">
        {imagePositions.map((position) => (
          <button
            aria-label={`Alinhar imagem: ${position.value}`}
            className={`h-7 border text-[11px] ${
              value === position.value
                ? "border-navy bg-navy text-white"
                : "border-navy/15 bg-white text-sand hover:border-terra hover:text-terra"
            }`}
            key={position.value}
            onClick={() => onChange(position.value)}
            type="button"
          >
            {position.label}
          </button>
        ))}
      </div>
    </div>
  );
}

export function LancamentoForm({ lancamento, importer, initialDirty = false, importBusy = false, importVersion = 0 }: { lancamento?: LancamentoFormData | null; importer?: (openMedia:()=>void)=>React.ReactNode; initialDirty?: boolean; importBusy?: boolean; importVersion?: number }) {
  const [tab,setTab]=useState(0);
  const [clientError,setClientError]=useState("");
  const [preview,setPreview]=useState<LancamentoDetail|null>(null);
  const [dirty,setDirty]=useState(initialDirty);
  const [reviewed,setReviewed]=useState(false);
  const formRef=useRef<HTMLFormElement>(null);
  const [fields,setFields]=useState<Record<string,string>>({bairro_nome:lancamento?.bairroNome ?? "",cidade:lancamento?.cidade ?? "Londrina",status:lancamento?.status ?? "",construtora_nome:lancamento?.construtoraNome ?? "",descricao:lancamento?.descricao ?? ""});
  const tabs=["Dados gerais","Hero","Conteúdo","Galeria e mídia","Revisão e publicação"];
  function captureChanges() {
    setDirty(true);setClientError("");
    if(formRef.current) {const data=new FormData(formRef.current);setFields(Object.fromEntries(["bairro_nome","cidade","status","construtora_nome","descricao"].map(key=>[key,String(data.get(key)??"")])));}
  }

  const [formState, formAction, pending] = useActionState(async (previous: { error?: string }, data: FormData) => {
    // React can reset native file inputs after a server validation response.
    // Submit the files still displayed in the editor, including on a retry.
    if (selectedCover) data.set("capa", selectedCover.file);
    if (selectedBuilderLogo) data.set("construtora_logo", selectedBuilderLogo.file);
    data.delete("galeria");
    for (const image of selectedImages) data.append("galeria", image.file);
    data.set("capa_existente", capaExistente);
    data.set("galeria_existente", galeriaExistente);
    return saveLancamentoAction(previous, data);
  }, {});
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [nome, setNome] = useState(lancamento?.nome ?? "");
  const [slug, setSlug] = useState(lancamento?.slug ?? "");
  const [slugTouched, setSlugTouched] = useState(Boolean(lancamento?.slug));
  useEffect(()=>{if(!importVersion)return;setNome(lancamento?.nome ?? "");setSlug(slugify(lancamento?.nome ?? ""));setSlugTouched(false);setDirty(true);setFields({bairro_nome:lancamento?.bairroNome ?? "",cidade:lancamento?.cidade ?? "Londrina",status:lancamento?.status ?? "",construtora_nome:lancamento?.construtoraNome ?? "",descricao:lancamento?.descricao ?? ""});},[importVersion]);
  const [existingCover, setExistingCover] = useState<EditableImage | null>(
    lancamento?.capa ?? null
  );
  const [selectedCover, setSelectedCover] = useState<SelectedImage | null>(null);
  const [existingBuilderLogo, setExistingBuilderLogo] = useState<EditableImage | null>(
    lancamento?.construtoraLogo ?? null
  );
  const [selectedBuilderLogo, setSelectedBuilderLogo] = useState<SelectedImage | null>(null);
  const [existingImages, setExistingImages] = useState<EditableImage[]>(
    lancamento?.galeria ?? []
  );
  const [selectedImages, setSelectedImages] = useState<SelectedImage[]>([]);
  const coverInputRef = useRef<HTMLInputElement>(null);
  const builderLogoInputRef = useRef<HTMLInputElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const objectUrlsRef = useRef<string[]>([]);

  useEffect(() => {
    if (!slugTouched) setSlug(slugify(nome));
  }, [nome, slugTouched]);

  useEffect(() => {
    if (selectedCover) URL.revokeObjectURL(selectedCover.previewUrl);
    setExistingCover(lancamento?.capa ?? null);
    setUploadError(null);
    setSelectedCover(null);
    setExistingImages(lancamento?.galeria ?? []);
    setSelectedImages((current) => {
      current.forEach((image) => URL.revokeObjectURL(image.previewUrl));
      return [];
    });
    if (coverInputRef.current) coverInputRef.current.value = "";
    if (fileInputRef.current) fileInputRef.current.value = "";
  }, [lancamento?.id, lancamento?.capa, lancamento?.galeria]);

  useEffect(()=>{
    if(selectedBuilderLogo) URL.revokeObjectURL(selectedBuilderLogo.previewUrl);
    setExistingBuilderLogo(lancamento?.construtoraLogo ?? null);
    setSelectedBuilderLogo(null);
    if(builderLogoInputRef.current)builderLogoInputRef.current.value="";
  },[lancamento?.id,lancamento?.construtoraLogo]);

  useEffect(() => {
    return () => {
      objectUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
    };
  }, []);

  useEffect(()=>{if(selectedCover || selectedBuilderLogo || selectedImages.length || existingCover !== (lancamento?.capa ?? null) || existingBuilderLogo !== (lancamento?.construtoraLogo ?? null) || existingImages !== (lancamento?.galeria ?? existingImages))setDirty(true);},[selectedCover,selectedBuilderLogo,selectedImages,existingCover,existingBuilderLogo,existingImages,lancamento]);
  useEffect(()=>{if(!formState.error)return;const message=formState.error.toLowerCase();setTab(message.includes("revis")?4:message.includes("capa")||message.includes("imagem")?3:message.includes("tipologia")||message.includes("pergunta")||message.includes("descrição")?2:0);},[formState]);
  const capaExistente = useMemo(
    () => (existingCover ? JSON.stringify([{ ...existingCover, position: normalizePosition(existingCover.position) }]) : ""),
    [existingCover]
  );

  const construtoraLogoExistente = useMemo(
    () => (existingBuilderLogo ? JSON.stringify([{ ...existingBuilderLogo }]) : ""),
    [existingBuilderLogo]
  );

  const galeriaExistente = useMemo(
    () =>
      JSON.stringify(
        existingImages.map((foto) => ({
          ...foto,
          position: normalizePosition(foto.position),
        }))
      ),
    [existingImages]
  );

  function syncFileInput(images: SelectedImage[]) {
    if (!fileInputRef.current || typeof DataTransfer === "undefined") return;

    const transfer = new DataTransfer();
    images.forEach((image) => transfer.items.add(image.file));
    fileInputRef.current.files = transfer.files;
  }

  function handleImageSelect(event: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.currentTarget.files ?? []);
    if (!files.length) return;

    const oversized = files.filter((file) => file.size > MAX_IMAGE_SIZE);
    if (oversized.length > 0) {
      setUploadError(
        `A imagem "${oversized[0].name}" excedeu o tamanho limite de ${formatBytes(
          MAX_IMAGE_SIZE
        )}.`
      );
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }

    setUploadError(null);
    const images = files.map((file) => {
      const previewUrl = URL.createObjectURL(file);
      objectUrlsRef.current.push(previewUrl);

      return {
        id: `${file.name}-${file.size}-${file.lastModified}-${crypto.randomUUID()}`,
        file,
        previewUrl,
        position: "center center" as ImagePosition,
      };
    });
    const nextImages = [...selectedImages, ...images].slice(0, 8);

    selectedImages
      .concat(images)
      .slice(8)
      .forEach((image) => URL.revokeObjectURL(image.previewUrl));
    setSelectedImages(nextImages);
    syncFileInput(nextImages);
  }

  function handleCoverSelect(event: React.ChangeEvent<HTMLInputElement>) {
    const [file] = Array.from(event.currentTarget.files ?? []);
    if (!file) return;

    if (file.size > MAX_IMAGE_SIZE) {
      setUploadError(
        `A imagem "${file.name}" excedeu o tamanho limite de ${formatBytes(MAX_IMAGE_SIZE)}.`
      );
      if (coverInputRef.current) coverInputRef.current.value = "";
      return;
    }

    setUploadError(null);
    if (selectedCover) URL.revokeObjectURL(selectedCover.previewUrl);

    const previewUrl = URL.createObjectURL(file);
    objectUrlsRef.current.push(previewUrl);
    setSelectedCover({
      id: `${file.name}-${file.size}-${file.lastModified}-${crypto.randomUUID()}`,
      file,
      previewUrl,
      position: "center center",
    });
  }

  function handleBuilderLogoSelect(event: React.ChangeEvent<HTMLInputElement>) {
    const [file] = Array.from(event.currentTarget.files ?? []);
    if (!file) return;

    if (file.size > MAX_IMAGE_SIZE) {
      setUploadError(
        `A imagem "${file.name}" excedeu o tamanho limite de ${formatBytes(MAX_IMAGE_SIZE)}.`
      );
      if (builderLogoInputRef.current) builderLogoInputRef.current.value = "";
      return;
    }

    setUploadError(null);
    if (selectedBuilderLogo) URL.revokeObjectURL(selectedBuilderLogo.previewUrl);

    const previewUrl = URL.createObjectURL(file);
    objectUrlsRef.current.push(previewUrl);
    setSelectedBuilderLogo({
      id: `${file.name}-${file.size}-${file.lastModified}-${crypto.randomUUID()}`,
      file,
      previewUrl,
      position: "center center",
    });
  }

  function removeSelectedCover() {
    if (selectedCover) URL.revokeObjectURL(selectedCover.previewUrl);
    setSelectedCover(null);
    setUploadError(null);
    if (coverInputRef.current) coverInputRef.current.value = "";
  }

  function removeSelectedBuilderLogo() {
    if (selectedBuilderLogo) URL.revokeObjectURL(selectedBuilderLogo.previewUrl);
    setSelectedBuilderLogo(null);
    setUploadError(null);
    if (builderLogoInputRef.current) builderLogoInputRef.current.value = "";
  }

  function updateSelectedImagePosition(id: string, position: ImagePosition) {
    setSelectedImages((current) =>
      current.map((image) => (image.id === id ? { ...image, position } : image))
    );
  }

  function removeSelectedImage(id: string) {
    const removed = selectedImages.find((image) => image.id === id);
    if (removed) URL.revokeObjectURL(removed.previewUrl);

    const nextImages = selectedImages.filter((image) => image.id !== id);
    setSelectedImages(nextImages);
    syncFileInput(nextImages);
  }

  function openPreview() {
    if(!formRef.current)return;
    try {
      const data=new FormData(formRef.current);const value=(key:string)=>String(data.get(key)??"").trim();
      const media=(item:EditableImage,principal=false)=>({...item,alt:item.alt??nome,position:item.position??"center center",principal});
      const cover=selectedCover?media({url:selectedCover.previewUrl,position:selectedCover.position},true):existingCover?media(existingCover,true):null;
      const logo=selectedBuilderLogo?media({url:selectedBuilderLogo.previewUrl}):existingBuilderLogo?media(existingBuilderLogo):null;
      const coordinate=(key:string)=>value(key)&&Number.isFinite(Number(value(key)))?Number(value(key)):null;
      setPreview({...parseEditorialForm(data),id:lancamento?.id??"",nome:value("nome"),slug:value("slug"),bairro:value("bairro_nome"),cidade:value("cidade"),estado:value("estado"),status:value("status"),construtoraNome:value("construtora_nome"),construtoraLogo:logo,entrega:value("entrega"),faixa:value("faixa"),metragens:value("metragens"),unidades:value("unidades"),descricao:value("descricao"),descricao2:value("descricao2"),diferenciais:value("diferenciais").split(/\r?\n|;/).map(v=>v.trim()).filter(Boolean),endereco:value("endereco"),latitude:coordinate("latitude"),longitude:coordinate("longitude"),image:cover?.url??null,imagePosition:cover?.position??"center center",capa:cover,galeria:[...existingImages.map(i=>media(i)),...selectedImages.map(i=>media({url:i.previewUrl,position:i.position}))]});
    } catch(error) {setTab(2);setClientError(error instanceof Error?error.message:"Confira os campos de conteúdo.");}
  }
  return (
    <form ref={formRef} action={formAction} className="space-y-6" encType="multipart/form-data" onChange={captureChanges} onClick={event=>{const button=(event.target as HTMLElement).closest("button");if(button && button.type === "button" && button.closest("[data-panel]") && !button.closest("[aria-label=\"Dispositivo da prévia\"]"))setDirty(true);}} onInvalidCapture={event=>{event.preventDefault();const input=event.target as HTMLInputElement;setClientError(input.validationMessage || "Confira o campo obrigatório indicado.");const panel=input.closest<HTMLElement>("[data-panel]");if(panel)setTab(Number(panel.dataset.panel));setTimeout(()=>{input.focus();},0);}} onSubmit={event=>{const button=(event.nativeEvent as SubmitEvent).submitter as HTMLButtonElement|null;if(button?.value==="draft"&&lancamento?.ativo&&!window.confirm("Retirar esta LP do ar e salvar como rascunho? Seu banner automático também será retirado."))event.preventDefault();}}>
      <UnsavedChanges dirty={dirty} pending={pending}/>
      {preview&&<LocalLaunchPreview data={preview} onClose={()=>setPreview(null)}/>}
      {lancamento?.id ? <input name="id" type="hidden" value={lancamento.id} /> : null}
      {formState.error ? (
        <p className="border border-terra/20 bg-terra/5 px-4 py-3 text-sm leading-relaxed text-terra">
          {formState.error}
        </p>
      ) : null}

      {uploadError ? (
        <p className="border border-terra/20 bg-terra/5 px-4 py-3 text-sm leading-relaxed text-terra">
          {uploadError}
        </p>
      ) : null}

<textarea hidden name="capa_existente" readOnly value={capaExistente}/><textarea hidden name="galeria_existente" readOnly value={galeriaExistente}/>
      <div className="cms-tabs" role="tablist" aria-label="Etapas de edição">{tabs.map((label,index)=><button type="button" role="tab" id={`editor-tab-${index}`} aria-controls={`editor-panel-${index}`} aria-selected={tab===index} tabIndex={tab===index?0:-1} key={label} onClick={()=>setTab(index)} onKeyDown={event=>{const next=event.key==="ArrowRight"?(index+1)%5:event.key==="ArrowLeft"?(index+4)%5:event.key==="Home"?0:event.key==="End"?4:null;if(next!==null){event.preventDefault();setTab(next);document.getElementById(`editor-tab-${next}`)?.focus();}}}>{index+1}. {label}{((index===0&&(!nome.trim()||!slug.trim()||!fields.bairro_nome.trim()))||(index===2&&!fields.descricao.trim())||(index===3&&!selectedCover&&!existingCover)||(index===4&&!reviewed))&&<span className="cms-pending" aria-label="Campos obrigatórios pendentes">●</span>}</button>)}</div>
<section id="editor-panel-0" role="tabpanel" aria-labelledby="editor-tab-0" data-panel="0" hidden={tab!==0} className="cms-tab-panel space-y-6">
{importer?.(()=>{setTab(3);requestAnimationFrame(()=>{coverInputRef.current?.focus();coverInputRef.current?.scrollIntoView({block:"center"});});})}
<fieldset disabled={importBusy} className="space-y-6 min-w-0">
      <div className="grid gap-4 md:grid-cols-2">
        <label className="block">
          <span className="mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.18em] text-sand">
            Nome
          </span>
          <input
            className="w-full border border-navy/15 bg-offwhite px-3 py-2.5 text-sm text-navy outline-none focus:border-terra"
            name="nome"
            onChange={(event) => setNome(event.target.value)}
            required
            value={nome}
          />
        </label>
        <label className="block">
          <span className="mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.18em] text-sand">
            Slug
          </span>
          <input
            className="w-full border border-navy/15 bg-offwhite px-3 py-2.5 text-sm text-navy outline-none focus:border-terra"
            name="slug"
            onChange={(event) => {
              setSlugTouched(true);
              setSlug(slugify(event.target.value));
            }}
            required
            value={slug}
          />
        </label>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Field defaultValue={lancamento?.bairroNome} label="Bairro" name="bairro_nome" />
        <Field defaultValue={lancamento?.cidade ?? "Londrina"} label="Cidade" name="cidade" />
        <Field defaultValue={lancamento?.estado ?? "PR"} label="Estado" name="estado" />
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Field defaultValue={lancamento?.status} label="Status" name="status" />
        <Field
          defaultValue={lancamento?.construtoraNome}
          label="Nome da construtora"
          name="construtora_nome"
        />
        <Field defaultValue={lancamento?.entrega} label="Entrega" name="entrega" />
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Field defaultValue={lancamento?.faixa} label="Faixa de valor" name="faixa" />
        <Field defaultValue={lancamento?.metragens} label="Metragens" name="metragens" />
        <Field defaultValue={lancamento?.unidades} label="Unidades" name="unidades" />
        <Field defaultValue={lancamento?.endereco} label="Endereço" name="endereco" />
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Field defaultValue={lancamento?.latitude} label="Latitude" name="latitude" />
        <Field defaultValue={lancamento?.longitude} label="Longitude" name="longitude" />
      </div>


</fieldset></section>
<section id="editor-panel-1" role="tabpanel" aria-labelledby="editor-tab-1" data-panel="1" hidden={tab!==1} className="cms-tab-panel space-y-6">
<fieldset disabled={importBusy} className="min-w-0"><HeroEditor initial={lancamento?.hero} nome={nome} cidade={fields.cidade} bairro={fields.bairro_nome} status={fields.status} construtoraNome={fields.construtora_nome} image={selectedCover?.previewUrl ?? existingCover?.url ?? null}/>

</fieldset></section>
<section id="editor-panel-2" role="tabpanel" aria-labelledby="editor-tab-2" data-panel="2" hidden={tab!==2} className="cms-tab-panel space-y-6">
<fieldset disabled={importBusy} className="space-y-6 min-w-0">
      <TextArea defaultValue={lancamento?.descricao} label="Sobre" name="descricao" rows={5} />
      <TextArea
        defaultValue={lancamento?.descricao2}
        label="Sobre - segundo parágrafo"
        name="descricao2"
        rows={4}
      />
      <TextArea
        defaultValue={lancamento?.diferenciais?.join("\n")}
        label="Diferenciais - um por linha"
        name="diferenciais"
        rows={5}
      />

      <fieldset className="space-y-4 border border-navy/15 p-4">
        <legend className="px-2 text-sm font-semibold">Conteúdo da landing page</legend>
        <Field defaultValue={lancamento?.subtitulo} label="Subtítulo (tipologia e localização)" name="subtitulo" />
        <EditorialRows name="tipologias" label="Tipologias e metragens" columns={["Nome", "Metragem", "Quantidade total no projeto (opcional)"]} initial={lancamento?.tipologias?.map(t=>[t.nome,t.metragem,t.quantidade]) ?? []}/>
        <Field defaultValue={lancamento?.observacaoAreas} label="Observação sobre metragens" name="observacao_areas" />
        <TextArea defaultValue={lancamento?.areasComuns?.join("\n")} label="Áreas comuns (uma por linha)" name="areas_comuns" />
        <TextArea defaultValue={lancamento?.localizacaoTexto} label="Descrição da localização" name="localizacao_texto" />
        <EditorialRows name="perguntas" label="Perguntas frequentes" columns={["Pergunta", "Resposta"]} initial={lancamento?.perguntas?.map(p=>[p.pergunta,p.resposta]) ?? []}/>
      </fieldset>

</fieldset></section>
<section id="editor-panel-3" role="tabpanel" aria-labelledby="editor-tab-3" data-panel="3" hidden={tab!==3} className="cms-tab-panel space-y-6">
<fieldset disabled={importBusy} className="space-y-6 min-w-0">
      <textarea
        className="hidden"
        name="construtora_logo_existente"
        readOnly
        value={construtoraLogoExistente}
      />

      <div className="border border-navy/10 bg-offwhite p-4">
        <span className="mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.18em] text-sand">
          Logo da construtora
        </span>
        <p className="mb-3 text-xs leading-relaxed text-sand">
          Campo opcional. Use arquivo de imagem em PNG, JPG ou WebP.
        </p>

        {existingBuilderLogo && !selectedBuilderLogo ? (
          <div className="mb-4 flex items-center justify-between gap-3 border border-navy/10 bg-white p-3">
            <div className="flex items-center gap-3">
              <div className="flex h-16 w-28 items-center justify-center overflow-hidden border border-navy/10 bg-offwhite p-2">
                <img
                  alt={existingBuilderLogo.alt || "Logo da construtora"}
                  className="max-h-full max-w-full object-contain"
                  src={existingBuilderLogo.url}
                />
              </div>
              <p className="line-clamp-2 text-xs text-sand">
                {existingBuilderLogo.alt || existingBuilderLogo.url}
              </p>
            </div>
            <button
              className="border border-navy/15 px-2 py-1 text-[9px] uppercase tracking-[0.12em] text-navy hover:border-terra hover:text-terra"
              onClick={() => setExistingBuilderLogo(null)}
              type="button"
            >
              Remover
            </button>
          </div>
        ) : null}

        {selectedBuilderLogo ? (
          <div className="mb-4 flex items-center justify-between gap-3 border border-navy/10 bg-white p-3">
            <div className="flex items-center gap-3">
              <div className="flex h-16 w-28 items-center justify-center overflow-hidden border border-navy/10 bg-offwhite p-2">
                <img
                  alt={selectedBuilderLogo.file.name}
                  className="max-h-full max-w-full object-contain"
                  src={selectedBuilderLogo.previewUrl}
                />
              </div>
              <div>
                <p className="line-clamp-1 text-xs text-navy">{selectedBuilderLogo.file.name}</p>
                <p className="mt-0.5 text-[11px] text-sand">
                  {formatBytes(selectedBuilderLogo.file.size)}
                </p>
              </div>
            </div>
            <button
              className="border border-navy/15 px-2 py-1 text-[9px] uppercase tracking-[0.12em] text-navy hover:border-terra hover:text-terra"
              onClick={removeSelectedBuilderLogo}
              type="button"
            >
              Remover
            </button>
          </div>
        ) : null}

        <MediaDropZone><input
          accept="image/*"
          className="w-full border border-navy/15 bg-white px-3 py-2.5 text-sm text-navy file:mr-4 file:border-0 file:bg-navy file:px-4 file:py-2 file:text-[10px] file:uppercase file:tracking-[0.16em] file:text-white"
          name="construtora_logo"
          onChange={handleBuilderLogoSelect}
          ref={builderLogoInputRef}
          type="file"
        /></MediaDropZone>
        <span className="mt-1.5 block text-xs text-sand">
          Opcional. Máximo de {formatBytes(MAX_IMAGE_SIZE)}.
        </span>
      </div>

      <div className="border border-navy/10 bg-offwhite p-4">
        <span className="mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.18em] text-sand">
          Imagem de capa
        </span>
        <p className="mb-3 text-xs leading-relaxed text-sand">
          Use uma imagem própria para o topo da página. O alinhamento 3x3 define qual área da imagem fica em foco no corte panorâmico.
        </p>

        {existingCover && !selectedCover ? (
          <div className="mb-4 border border-navy/10 bg-white p-2">
            <div className="aspect-[21/9] overflow-hidden bg-offwhite">
              <img
                alt={existingCover.alt || `${lancamento?.nome ?? "Lançamento"} - capa`}
                className="h-full w-full object-cover"
                src={existingCover.url}
                style={{ objectPosition: normalizePosition(existingCover.position) }}
              />
            </div>
            <div className="mt-2 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <p className="line-clamp-2 text-xs text-sand">{existingCover.alt || existingCover.url}</p>
              <div className="flex shrink-0 items-start gap-3">
                <ImageAlignmentGrid
                  value={normalizePosition(existingCover.position)}
                  onChange={(position) =>
                    setExistingCover((current) => (current ? { ...current, position } : current))
                  }
                />
                <button
                  className="border border-navy/15 px-2 py-1 text-[9px] uppercase tracking-[0.12em] text-navy hover:border-terra hover:text-terra"
                  onClick={() => setExistingCover(null)}
                  type="button"
                >
                  Remover
                </button>
              </div>
            </div>
          </div>
        ) : null}

        {selectedCover ? (
          <div className="mb-4 border border-navy/10 bg-white p-2">
            <div className="aspect-[21/9] overflow-hidden bg-offwhite">
              <img
                alt={selectedCover.file.name}
                className="h-full w-full object-cover"
                src={selectedCover.previewUrl}
                style={{ objectPosition: selectedCover.position }}
              />
            </div>
            <div className="mt-2 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <p className="line-clamp-1 text-xs text-navy">{selectedCover.file.name}</p>
                <p className="mt-0.5 text-[11px] text-sand">{formatBytes(selectedCover.file.size)}</p>
              </div>
              <div className="flex shrink-0 items-start gap-3">
                <ImageAlignmentGrid
                  name="capa_alinhamento"
                  value={selectedCover.position}
                  onChange={(position) => setSelectedCover((current) => current ? { ...current, position } : current)}
                />
                <button
                  className="border border-navy/15 px-2 py-1 text-[9px] uppercase tracking-[0.12em] text-navy hover:border-terra hover:text-terra"
                  onClick={removeSelectedCover}
                  type="button"
                >
                  Remover
                </button>
              </div>
            </div>
          </div>
        ) : null}

        <MediaDropZone><input
          accept="image/*"
          className="w-full border border-navy/15 bg-white px-3 py-2.5 text-sm text-navy file:mr-4 file:border-0 file:bg-navy file:px-4 file:py-2 file:text-[10px] file:uppercase file:tracking-[0.16em] file:text-white"
          name="capa"
          onChange={handleCoverSelect}
          ref={coverInputRef}
          type="file"
        /></MediaDropZone>
        <span className="mt-1.5 block text-xs text-sand">
          Apenas imagem. Máximo de {formatBytes(MAX_IMAGE_SIZE)}.
        </span>
      </div>

      {existingImages.length > 0 ? (
        <div>
          <span className="mb-2 block text-[10px] font-semibold uppercase tracking-[0.18em] text-sand">
            Imagens salvas na galeria
          </span>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {existingImages.map((image, index) => (
              <div className="border border-navy/10 bg-offwhite p-2" key={`${image.url}-${index}`}>
                <div className="aspect-[4/3] overflow-hidden bg-white">
                  <img
                    alt={image.alt || `${lancamento?.nome ?? "Lançamento"} - foto ${index + 1}`}
                    className="h-full w-full object-cover"
                    src={image.url}
                    style={{ objectPosition: normalizePosition(image.position) }}
                  />
                </div>
                <div className="mt-2 flex flex-col gap-3">
                  <p className="line-clamp-2 text-xs text-sand">{image.alt || image.url}</p>
                  <div className="flex items-start justify-between gap-2">
                    <ImageAlignmentGrid
                      value={normalizePosition(image.position)}
                      onChange={(position) =>
                        setExistingImages((current) =>
                          current.map((item, itemIndex) =>
                            itemIndex === index ? { ...item, position } : item
                          )
                        )
                      }
                    />
                    <button
                      className="border border-navy/15 px-2 py-1 text-[9px] uppercase tracking-[0.12em] text-navy hover:border-terra hover:text-terra"
                      onClick={() =>
                        setExistingImages((current) => current.filter((_, itemIndex) => itemIndex !== index))
                      }
                      type="button"
                    >
                      Remover
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : null}

      <label className="block">
        <span className="mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.18em] text-sand">
          Novas imagens da galeria
        </span>
        <MediaDropZone><input
          accept="image/*"
          className="w-full border border-navy/15 bg-offwhite px-3 py-2.5 text-sm text-navy file:mr-4 file:border-0 file:bg-navy file:px-4 file:py-2 file:text-[10px] file:uppercase file:tracking-[0.16em] file:text-white"
          multiple
          name="galeria"
          onChange={handleImageSelect}
          ref={fileInputRef}
          type="file"
        /></MediaDropZone>
        <span className="mt-1.5 block text-xs text-sand">
          Apenas imagens. Máximo de 8 arquivos por envio, {formatBytes(MAX_IMAGE_SIZE)} por imagem.
        </span>
      </label>

      {selectedImages.length > 0 ? (
        <div>
          <span className="mb-2 block text-[10px] font-semibold uppercase tracking-[0.18em] text-sand">
            Imagens selecionadas para galeria
          </span>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {selectedImages.map((image) => (
              <div className="border border-navy/10 bg-offwhite p-2" key={image.id}>
                <div className="aspect-[4/3] overflow-hidden bg-white">
                  <img
                    alt={image.file.name}
                    className="h-full w-full object-cover"
                    src={image.previewUrl}
                    style={{ objectPosition: image.position }}
                  />
                </div>
                <div className="mt-2 flex flex-col gap-3">
                  <div>
                    <p className="line-clamp-1 text-xs text-navy">{image.file.name}</p>
                    <p className="mt-0.5 text-[11px] text-sand">{formatBytes(image.file.size)}</p>
                  </div>
                  <div className="flex items-start justify-between gap-2">
                    <ImageAlignmentGrid
                      name="galeria_alinhamento"
                      value={image.position}
                      onChange={(position) => updateSelectedImagePosition(image.id, position)}
                    />
                    <button
                      className="border border-navy/15 px-2 py-1 text-[9px] uppercase tracking-[0.12em] text-navy hover:border-terra hover:text-terra"
                      onClick={() => removeSelectedImage(image.id)}
                      type="button"
                    >
                      Remover
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : null}


</fieldset></section>
<section id="editor-panel-4" role="tabpanel" aria-labelledby="editor-tab-4" data-panel="4" hidden={tab!==4} className="cms-tab-panel space-y-6">
<fieldset disabled={importBusy} className="space-y-6 min-w-0">
      <div className="grid gap-4 md:grid-cols-3">
        <Field defaultValue={lancamento?.kenloCodigo} label="Código do CRM" name="kenlo_codigo" />
        <Field defaultValue={lancamento?.imovelId} label="Imóvel relacionado UUID" name="imovel_id" />
        <p className="self-end pb-2 text-sm text-navy">Status atual: <strong>{lancamento?.ativo ? "Publicado" : "Rascunho"}</strong></p>
      </div>

      <fieldset className="space-y-4">
        <Field defaultValue={lancamento?.bookNome} label="Book de origem" name="book_nome" />
        <TextArea defaultValue={lancamento?.pendencias?.join("\n")} label="Notas internas de revisão (não aparecem no site)" name="pendencias" />
        <label className="flex items-start gap-2 text-sm"><input type="checkbox" name="revisado" className="mt-1" checked={reviewed} onChange={event=>setReviewed(event.target.checked)} />Revisei os textos, metragens, status e imagens. As quantidades do projeto não representam disponibilidade de venda. Obrigatório para publicar.</label>
      </fieldset>


</fieldset></section>
      <div className="cms-editor-bar space-y-3">
        {clientError && <p role="alert" className="text-terra">{clientError}</p>}
        {formState.error && <p role="alert" className="text-sm text-terra">{formState.error}</p>}
        <p className="text-sm text-navy">Publicar disponibiliza a LP no site, no menu, no card Lançamentos e no banner da home. Marque a revisão editorial acima antes de publicar.</p>
        <p role="status" className="cms-muted">{dirty ? "Alterações não salvas" : "Nenhuma alteração pendente"}</p>
        <div className="cms-actions">
          <Link className="cms-button" href="/admin/lancamentos">Voltar para lançamentos</Link>
          <button type="button" className="cms-button" onClick={openPreview}>Visualizar prévia</button>
          <button className="bg-terra px-6 py-3 text-sm font-semibold text-white disabled:opacity-50" disabled={pending || importBusy} type="submit" name="publication" value="publish">
            {pending ? "Salvando..." : lancamento?.ativo ? "Atualizar LP publicada" : "Publicar LP"}
          </button>
          <button className="border border-navy/20 px-6 py-3 text-sm text-navy disabled:opacity-50" disabled={pending || importBusy} type="submit" name="publication" value="draft">
            {lancamento?.ativo ? "Retirar do ar e salvar rascunho" : "Salvar rascunho"}
          </button>
        </div>
      </div>
    </form>
  );
}
