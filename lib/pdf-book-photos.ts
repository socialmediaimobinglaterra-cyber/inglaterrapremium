import type { PDFPageProxy } from "pdfjs-dist";

type PdfPhoto = { width:number; height:number; kind?:number; data?:Uint8Array|Uint8ClampedArray; bitmap?:ImageBitmap };
type ImageCodes = {paintImageXObject:number;paintInlineImageXObject:number};
/** Read embedded photographs, not a rasterization of the page and its typography. */
export async function embeddedBookImages(page:PDFPageProxy,codes:ImageCodes) {
  const ops=await page.getOperatorList();
  const photos:PdfPhoto[]=[];const seen=new Set<string|object>();
  for(let i=0;i<ops.fnArray.length;i++) {
    const code=ops.fnArray[i];
    if(code!==codes.paintImageXObject && code!==codes.paintInlineImageXObject)continue;
    const source=ops.argsArray[i][0] as string|PdfPhoto;
    if(seen.has(source))continue;seen.add(source);
    const photo=typeof source==='string'
      ? await new Promise<PdfPhoto|null>(resolve=>(source.startsWith('g_')?page.commonObjs:page.objs).get(source,resolve))
      : source;
    if(!photo)throw new Error('Não foi possível decodificar uma imagem do PDF. Tente importar novamente ou envie as fotos manualmente.');
    // Exclude small icons, logos and decorative strips before the existing visual review.
    if(Math.min(photo.width,photo.height)<240 || Math.max(photo.width,photo.height)<500)continue;
    if(!photo.bitmap && !photo.data)throw new Error('A imagem do PDF não pôde ser lida. Envie a fotografia manualmente.');
    photos.push(photo);
  }
  return photos;
}

export function bookPhotoCanvas(photo:PdfPhoto,maxWidth:number) {
  const scale=Math.min(1,maxWidth/photo.width,1600/photo.height);
  const canvas=document.createElement('canvas');
  canvas.width=Math.max(1,Math.round(photo.width*scale));canvas.height=Math.max(1,Math.round(photo.height*scale));
  const context=canvas.getContext('2d')!;
  context.fillStyle='#fff';context.fillRect(0,0,canvas.width,canvas.height);
  if(photo.bitmap){context.drawImage(photo.bitmap,0,0,canvas.width,canvas.height);return canvas;}
  const source=document.createElement('canvas');source.width=photo.width;source.height=photo.height;
  try {
    const pixels=source.getContext('2d')!.createImageData(photo.width,photo.height);
    const raw=photo.data!;
    if(photo.kind===3)pixels.data.set(raw);
    else if(photo.kind===2){for(let i=0,j=0;i<raw.length;i+=3,j+=4){pixels.data[j]=raw[i];pixels.data[j+1]=raw[i+1];pixels.data[j+2]=raw[i+2];pixels.data[j+3]=255;}}
    else if(photo.kind===1){const stride=Math.ceil(photo.width/8);for(let y=0;y<photo.height;y++)for(let x=0;x<photo.width;x++){const j=(y*photo.width+x)*4;const value=(raw[y*stride+(x>>3)]&(128>>(x&7)))?255:0;pixels.data[j]=pixels.data[j+1]=pixels.data[j+2]=value;pixels.data[j+3]=255;}}
    else throw new Error('Formato de imagem não suportado. Envie esta foto manualmente.');
    source.getContext('2d')!.putImageData(pixels,0,0);context.drawImage(source,0,0,canvas.width,canvas.height);
    return canvas;
  } finally {source.width=0;source.height=0;}
}
