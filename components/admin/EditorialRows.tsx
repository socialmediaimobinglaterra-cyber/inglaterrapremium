"use client";
import { useEffect, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
export function EditorialRows({name,label,columns,initial}:{name:string;label:string;columns:string[];initial:string[][]}) {
  const serialized=JSON.stringify(initial);
  const [rows,setRows]=useState<string[][]>(()=>initial);
  useEffect(()=>setRows(JSON.parse(serialized)),[serialized]);
  return <fieldset className="space-y-4"><legend className="font-medium">{label}</legend><input type="hidden" name={name} value={rows.filter(row=>row.some(v=>v.trim())).map(row=>row.join(" | ")).join("\n")}/>
    {rows.map((row,index)=><div className="grid gap-3 rounded-lg border border-[#e4e0da] p-4" key={index}><div className="flex items-center justify-between"><span className="cms-muted text-sm">Item {index+1}</span><button type="button" className="cms-button" aria-label={`Remover ${label.toLowerCase()} ${index+1}`} onClick={()=>setRows(current=>current.filter((_,i)=>i!==index))}><Trash2 size={16}/> Remover</button></div><div className={`grid gap-4 ${columns.length===3?"md:grid-cols-3":"md:grid-cols-2"}`}>{columns.map((column,col)=><label key={column}>{column}<textarea className="mt-2 w-full" rows={name==="perguntas"&&col===1?3:2} value={row[col]??""} onChange={e=>setRows(current=>current.map((r,i)=>i===index?r.map((v,j)=>j===col?e.target.value.replace(/\r?\n/g," ").replace(/\|/g,"—"):v):r))}/></label>)}</div></div>)}
    <button type="button" className="cms-button" onClick={()=>setRows(current=>[...current,columns.map(()=>"")])}><Plus size={16}/> Adicionar item</button>
  </fieldset>;
}
