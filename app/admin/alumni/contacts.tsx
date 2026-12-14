"use client";
import {useEffect,useState} from "react";
import {supabase} from "../../../lib/supabase";
import s from "./contacts.module.css";
type Source={file:string;sheet:string;row:number;email:string;phone:string};
type Contact={id:string;cohort:number;full_name:string;document:string;email:string;phone:string;source_rows:number;issues:string[];sources:Source[];authorization_status:string};
type Result={contacts:Contact[];total:number;counts:{year:number;count:number}[]};
export default function AlumniContacts(){
 const [year,setYear]=useState(2026),[page,setPage]=useState(0),[input,setInput]=useState(""),[query,setQuery]=useState(""),[filter,setFilter]=useState("all");
 const [data,setData]=useState<Result|null>(null),[busy,setBusy]=useState(true),[error,setError]=useState("");
 useEffect(()=>{const controller=new AbortController();setBusy(true);setError("");setData(null);
  async function load(){try{
   const {data:{session}}=await supabase.auth.getSession();if(!session)throw Error("Inicia sesión en Administración para consultar las bases.");
   const p=new URLSearchParams({cohort:String(year),page:String(page),q:query,filter});
   const r=await fetch("/api/alumni/contacts?"+p,{headers:{Authorization:"Bearer "+session.access_token},cache:"no-store",signal:controller.signal});
   const value=await r.json();if(!r.ok)throw Error(value.error||"No fue posible consultar la base.");if(!controller.signal.aborted)setData(value);
  }catch(e){if(!controller.signal.aborted)setError(e instanceof Error?e.message:"No fue posible consultar la base.");}finally{if(!controller.signal.aborted)setBusy(false);}}
  load();return()=>controller.abort();
 },[year,page,query,filter]);
 function selectYear(value:number){setYear(value);setPage(0);setInput("");setQuery("");setFilter("all");}
 return <section className={s.panel} aria-label="Bases de Alumni por formatura"><h2>Bases por formatura</h2><p>Contactos de las listas visibles de 2022 a 2026. Cada persona se conserva en los años donde aparece; las coincidencias dentro de un mismo año se consolidan conservando sus fuentes.</p>
 <div className={s.years} role="group" aria-label="Elegir formatura">{[2022,2023,2024,2025,2026].map(value=><button key={value} type="button" aria-pressed={year===value} onClick={()=>selectYear(value)}>Formatura {value}{data&&<small>{data.counts.find(c=>c.year===value)?.count??0} contactos</small>}</button>)}</div>
 <form className={s.search} onSubmit={e=>{e.preventDefault();setPage(0);setQuery(input.trim());}}><label>Buscar nombre, correo o documento<input value={input} maxLength={80} onChange={e=>setInput(e.target.value)} placeholder="Escribe un dato del contacto"/></label><label>Mostrar<select value={filter} onChange={e=>{setFilter(e.target.value);setPage(0);}}><option value="all">Todos</option><option value="review">Datos por revisar</option><option value="no_email">Sin correo con formato válido</option></select></label><button type="submit" disabled={busy}>Buscar</button></form>
 <p className={s.note}>El año corresponde al listado, no certifica la fecha individual de graduación. Las bases no incluyen notas académicas y sus contactos no están publicados en la web. La autorización de invitaciones está pendiente de verificar.</p>
 {busy&&<p role="status">Cargando formatura {year}…</p>}{error&&<p role="alert" className={s.error}>{error}</p>}
 {data&&<><p role="status"><strong>Formatura {year}</strong>: {data.total} contactos{query||filter!=="all"?" con los filtros actuales":""}.</p><div className={s.list}>{!data.contacts.length&&<p>No hay contactos con estos filtros.</p>}{data.contacts.map(c=><article key={c.id} className={s.contact}><div><h3>{c.full_name}</h3><p>{c.email||"Correo por revisar"}<br/>{c.phone||"Sin celular normalizado en este listado"}</p></div><div><strong>{c.issues.length?"Datos por revisar":"Datos básicos completos"}</strong>{c.issues.length>0&&<ul>{c.issues.map(issue=><li key={issue}>{issue}</li>)}</ul>}<p>Invitaciones: {({unverified:"autorización por verificar",authorized:"autorización registrada",withdrawn:"retiro registrado"})[c.authorization_status]||"por verificar"}.</p><details><summary>Ver documento y origen ({c.source_rows} {c.source_rows===1?"fila":"filas"})</summary><p>Documento: {c.document||"No disponible"}</p>{c.sources.map((origin,i)=><p key={i}>{origin.file}<br/>Hoja: {origin.sheet}. Fila: {origin.row}.<br/>Correo fuente: {origin.email||"Sin correo"}<br/>Celular fuente: {origin.phone||"Sin celular"}</p>)}</details></div></article>)}</div><div className={s.pagination}><button type="button" disabled={busy||page===0} onClick={()=>setPage(page-1)}>Anterior</button><span>Página {page+1} de {Math.max(1,Math.ceil(data.total/50))}</span><button type="button" disabled={busy||(page+1)*50>=data.total} onClick={()=>setPage(page+1)}>Siguiente</button></div></>}
 </section>;
}
