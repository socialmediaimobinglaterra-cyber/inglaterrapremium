import type { ImageReview } from "./book-image-review";

/** Keeps completed batches so an explicit retry never resends those images. */
export async function reviewPendingBookPages<T extends {page:number}>(
  pages:T[], cache:Map<number,ImageReview>,
  request:(batch:T[])=>Promise<ImageReview[]>,
  progress:(completed:number,total:number)=>void,
  batchSize=8,
) {
  const pending=pages.filter(page=>!cache.has(page.page));
  for(let start=0;start<pending.length;start+=batchSize){
    const batch=pending.slice(start,start+batchSize);
    progress(pages.filter(page=>cache.has(page.page)).length,pages.length);
    try {
      const reviews=await request(batch);
      for(const page of batch){
        const matches=reviews.filter(review=>review.page===page.page && typeof review.photo==="boolean");
        if(matches.length===1)cache.set(page.page,matches[0]);
      }
      if(batch.some(page=>!cache.has(page.page)))throw new Error("Algumas páginas não foram analisadas. As sugestões concluídas foram preservadas; retome apenas as pendentes.");
    }catch(error){return {complete:false,error:error instanceof Error && error.name==="TimeoutError"?"O tempo de análise deste lote terminou. Você pode retomar as imagens pendentes.":error instanceof Error?error.message:"Não foi possível analisar este lote de imagens."};}
  }
  progress(pages.length,pages.length);
  return {complete:true,error:""};
}
