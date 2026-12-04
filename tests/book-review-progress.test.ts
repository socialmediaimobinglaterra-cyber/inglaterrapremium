import {test} from "node:test";
import assert from "node:assert/strict";
import {reviewPendingBookPages} from "../lib/book-review-progress";
import type {ImageReview} from "../lib/book-image-review";
const pages=Array.from({length:19},(_,index)=>({page:index+1}));
const reviews=(batch:typeof pages)=>batch.map(({page})=>({page,photo:true,label:"",facade:false}));
test("failed batch preserves completed reviews; explicit retry requests only remaining pages",async()=>{
 const cache=new Map<number,ImageReview>();const calls:number[][]=[];
 const result=await reviewPendingBookPages(pages,cache,async batch=>{calls.push(batch.map(p=>p.page));if(batch[0].page===9)throw new Error("Serviço indisponível");return reviews(batch);},()=>{});
 assert.equal(result.complete,false);assert.equal(cache.size,8);assert.equal(calls.length,2);
 const resumed:number[][]=[];
 const retry=await reviewPendingBookPages(pages,cache,async batch=>{resumed.push(batch.map(p=>p.page));return reviews(batch);},()=>{});
 assert.equal(retry.complete,true);assert.equal(cache.size,19);assert.deepEqual(resumed,[[9,10,11,12,13,14,15,16],[17,18,19]]);
});
test("incomplete batch is not cached and timeout has actionable feedback",async()=>{
 const cache=new Map<number,ImageReview>();
 const incomplete=await reviewPendingBookPages(pages,cache,async()=>[],()=>{});
 assert.equal(incomplete.complete,false);assert.equal(cache.size,0);
 const timeout=await reviewPendingBookPages(pages,cache,async()=>{const error=new Error();error.name="TimeoutError";throw error;},()=>{});
 assert.match(timeout.error,/retomar/);assert.equal(cache.size,0);
});
test("partial results are retained and retry can use smaller batches",async()=>{
 const cache=new Map<number,ImageReview>();
 await reviewPendingBookPages(pages,cache,async batch=>reviews(batch.slice(0,3)),()=>{});
 assert.equal(cache.size,3);
 const sizes:number[]=[];
 const result=await reviewPendingBookPages(pages,cache,async batch=>{sizes.push(batch.length);return reviews(batch);},()=>{},4);
 assert.equal(result.complete,true);assert.deepEqual(sizes,[4,4,4,4]);
});
