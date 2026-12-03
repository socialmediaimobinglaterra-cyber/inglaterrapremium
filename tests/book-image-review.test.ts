import { test } from "node:test";
import assert from "node:assert/strict";
import { normalizeImageReviews, suggestBookImages } from "../lib/book-image-review";
import { normalizeBookDraft } from "../lib/lancamento-content";

test("photo suggestions exclude plans and graphics, preserve captions and prefer facade",()=>{
  const pages=[1,2,3,4].map(page=>({page}));
  const images=[
    {page:1,photo:false,label:"Planta",facade:false},
    {page:2,photo:true,label:"Academia",facade:false},
    {page:3,photo:true,label:"",facade:true},
    {page:4,photo:false,label:"Mapa",facade:false},
  ];
  const result=suggestBookImages(pages,normalizeImageReviews({images},pages.map(p=>p.page)));
  assert.deepEqual(result.candidates.filter(c=>c.selected).map(c=>c.page),[2,3]);
  assert.equal(result.cover,3);assert.equal(result.candidates[1].label,"Academia");assert.equal(result.candidates[2].label,"");
});
test("selection is bounded and absent or ambiguous review cannot silently select a page",()=>{
  const pages=Array.from({length:25},(_,i)=>({page:i+1}));
  const result=suggestBookImages(pages,pages.map(p=>({...p,photo:true,label:"",facade:false})));
  assert.equal(result.candidates.filter(p=>p.selected).length,20);
  assert.equal(suggestBookImages(pages,[]).cover,null);
  assert.throws(()=>normalizeImageReviews({images:[]},[1]));
  assert.throws(()=>normalizeImageReviews({images:[{page:1,photo:true},{page:1,photo:false}]},[1]));
});
test("project unit total is imported when present, never replaced with invented availability",()=>{
  assert.equal(normalizeBookDraft({unidades:"323 unidades no projeto"}).unidades,"323 unidades no projeto");
  assert.equal(normalizeBookDraft({}).unidades,"");
});
