"use client";
import {useEffect,useState,useRef} from 'react';
import {supabase} from '../../../../lib/supabase';
import {q10PeriodGroup,q10Family,q10ProgramFor,type Q10Catalog,type Q10Course,type Q10Period} from '../../../lib/q10-course-rules';
import s from './q10.module.css';
type Data={catalog:Q10Catalog;templates:Q10Course[];courses:Q10Course[]};
type Row=Q10Course&{existing_id:number|null};
export default function Q10Cycles(){
 const [year,setYear]=useState(2027),[data,setData]=useState<Data|null>(null),[sources,setSources]=useState<number[]>([]),[periods,setPeriods]=useState<string[]>([]),[rows,setRows]=useState<Row[]>([]),[hash,setHash]=useState(''),[message,setMessage]=useState(''),[busy,setBusy]=useState(false),[step,setStep]=useState(1);
 const panel=useRef<HTMLElement>(null),requestId=useRef(0);
 async function api(body?:unknown){const {data:{session}}=await supabase.auth.getSession();if(!session)throw Error('Inicia sesión en Administración.');const r=await fetch('/api/q10/admin/cursos?year='+year,{method:body?'POST':'GET',cache:'no-store',headers:{Authorization:'Bearer '+session.access_token,...(body?{'Content-Type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{})});const d=await r.json();if(!r.ok)throw Error(d.error||'No fue posible consultar los cursos.');return d;}
 async function load(){const id=++requestId.current;setBusy(true);setData(null);setSources([]);setPeriods([]);setRows([]);setHash('');setStep(1);setMessage('');try{const d:Data=await api();if(id===requestId.current)setData(d);}catch(e){if(id===requestId.current)setMessage((e as Error).message);}finally{if(id===requestId.current)setBusy(false);}}
 useEffect(()=>{void load();return()=>{requestId.current++;};},[year]);
 function go(next:number){setStep(next);setMessage('');setTimeout(()=>{panel.current?.scrollIntoView({behavior:'smooth',block:'start'});panel.current?.focus();},0);}
 function clearPreview(){setRows([]);setHash('');setMessage('');}
 const chosen=data?.templates.filter(c=>sources.includes(c.id!))||[];
 const families=new Set<string>(chosen.map(c=>q10Family(c.name)));
 const groups=new Map<string,Q10Period[]>();
 if(data)for(const p of data.catalog.periods.filter(p=>p.year===year&&families.has(p.family))){const key=q10PeriodGroup(p);groups.set(key,[...(groups.get(key)||[]),p]);}
 const selectedPeriods=[...groups.values()].flat().filter(p=>periods.includes(p.value));
 function missing(c:Q10Course){return !data||!q10ProgramFor(c,data.catalog)||!data.catalog.sitesJourneys.some(p=>p.value===String(c.q10_site_journey_id||''));}
 const missingCourses=chosen.filter(missing);
 async function preview(){setBusy(true);setMessage('');try{const d=await api({action:'preview',year,source_ids:sources,period_ids:selectedPeriods.map(p=>p.value)});setRows(d.rows);setHash(d.hash);go(3);}catch(e){setRows([]);setHash('');setMessage((e as Error).message);}finally{setBusy(false);}}
 async function create(){setBusy(true);setMessage('');try{const d=await api({action:'create_drafts',year,source_ids:sources,period_ids:selectedPeriods.map(p=>p.value),hash});await load();setMessage(`${d.created} cursos creados en borrador. ${d.existing} existentes conservados. Abre cada curso para completar precio, cupos y revisar el horario antes de publicar.`);}catch(e){setMessage((e as Error).message);}finally{setBusy(false);}}
 const money=(v:unknown)=>Number(v)>0?new Intl.NumberFormat('es-CO',{style:'currency',currency:'COP',maximumFractionDigits:0}).format(Number(v)):'Precio pendiente';
 return <main className={s.main}>
  <a href="/admin/cursos">← Volver a Cursos</a>
  <header><span>ADMINISTRACIÓN IBRACO</span><h1>Reutilizar cursos</h1><p>Copia la información de cursos anteriores para preparar la nueva oferta. También puedes <a href="/admin/cursos/nuevo">crear un curso desde cero</a>.</p></header>
  <label className={s.year}>¿Para qué año?<select value={year} disabled={busy} onChange={e=>setYear(Number(e.target.value))}>{Array.from({length:9},(_,i)=>2027+i).map(y=><option key={y}>{y}</option>)}</select></label>
  {message&&<div role="status" className={s.notice}><p>{message}</p>{!data&&<button onClick={()=>void load()} disabled={busy}>Volver a intentar</button>}</div>}
  {busy&&!data&&<p role="status">Cargando cursos y ciclos disponibles…</p>}
  {data&&<>
   <ol className={s.steps} aria-label="Pasos para preparar cursos"><li aria-current={step===1?'step':undefined}>1. Elige cursos</li><li aria-current={step===2?'step':undefined}>2. Elige ciclos</li><li aria-current={step===3?'step':undefined}>3. Revisa y crea</li></ol>
   <section ref={panel} tabIndex={-1} className={s.panel} aria-labelledby="step-title">
    {step===1&&<><h2 id="step-title">¿Qué cursos de {year-1} quieres reutilizar?</h2><p>Se copia la imagen, sede y horario. Después podrás modificarlos. El precio y los cupos se completan para {year}.</p>
     {!data.templates.length?<div className={s.notice}><p>No hay cursos anteriores para reutilizar. Puedes crear tu curso directamente.</p><a className={s.primaryLink} href="/admin/cursos/nuevo">+ Crear curso</a></div>:<><div className={s.list}>{data.templates.map(c=><label className={s.choice} key={c.id}><input type="checkbox" checked={sources.includes(c.id!)} disabled={busy} onChange={e=>{setSources(e.target.checked?[...sources,c.id!]:sources.filter(id=>id!==c.id));setPeriods([]);clearPreview();}}/><span><strong>{c.name}</strong><br/>{c.campus} · {c.days?.join(', ')} · {c.start_time?.slice(0,5)}–{c.end_time?.slice(0,5)}<br/><small>{c.status==='published'?'Publicado':'Borrador'} de {year-1}{missing(c)&&' · Falta configurar la vinculación con Q10'}</small></span></label>)}</div>
     {!!missingCourses.length&&<div role="status" className={s.notice}><p>Completa el programa y la sede-jornada Q10 de estos cursos antes de reutilizarlos:</p>{missingCourses.map(c=><p key={c.id}><a href={'/admin/cursos/'+c.id}>Configurar {c.name} · {c.campus}</a></p>)}<button onClick={()=>void load()} disabled={busy}>Actualizar después de guardar</button></div>}
     <div className={s.actions}><button disabled={busy||!sources.length||!!missingCourses.length} onClick={()=>go(2)}>Continuar: elegir ciclos</button><span>{sources.length?`${sources.length} cursos seleccionados`:'Selecciona al menos un curso para continuar.'}</span></div></>}
    </>}
    {step===2&&<><h2 id="step-title">¿En qué ciclos de {year} los vas a ofrecer?</h2><p>Solo se muestran los ciclos que corresponden a los cursos seleccionados. Marca los que vas a preparar.</p>
     {!groups.size&&<p role="status">No hay ciclos de este año para los cursos seleccionados. Puedes volver y elegir otros cursos o <a href="/admin/cursos/nuevo">crear uno nuevo</a>.</p>}
     {[...groups.entries()].map(([key,ps])=><fieldset className={s.period} key={key}><legend>{ps[0].name}</legend>{ps.length===1?<label><input type="checkbox" checked={periods.includes(ps[0].value)} disabled={busy} onChange={e=>{setPeriods(e.target.checked?[...periods,ps[0].value]:periods.filter(id=>id!==ps[0].value));clearPreview();}}/>{ps[0].start_date} a {ps[0].end_date}</label>:<><p>Q10 tiene más de una opción con este nombre. Confirma con coordinación académica cuál corresponde.</p><select aria-label={'Opción de '+ps[0].name} value={ps.find(p=>periods.includes(p.value))?.value||''} disabled={busy} onChange={e=>{setPeriods([...periods.filter(id=>!ps.some(p=>p.value===id)),...(e.target.value?[e.target.value]:[])]);clearPreview();}}><option value="">No incluir este ciclo</option>{ps.map(p=><option key={p.value} value={p.value}>{p.start_date} a {p.end_date} · Referencia Q10 {p.value}</option>)}</select></>}</fieldset>)}
     <div className={s.actions}><button className={s.secondary} onClick={()=>go(1)} disabled={busy}>Volver</button><button disabled={busy||!selectedPeriods.length} onClick={()=>void preview()}>{busy?'Preparando…':'Revisar cursos a crear'}</button></div>{!selectedPeriods.length&&<p>Selecciona al menos un ciclo para continuar.</p>}
    </>}
    {step===3&&hash&&<><h2 id="step-title">Revisa los cursos antes de crearlos</h2><p>{rows.filter(r=>!r.existing_id).length} cursos nuevos. {rows.filter(r=>r.existing_id).length} ya existentes se conservarán. Los nuevos quedarán en borrador, con precio y cupos pendientes.</p><div className={s.scroll}><table><thead><tr><th>Curso y sede</th><th>Ciclo y fechas</th><th>Horario</th><th>Resultado</th></tr></thead><tbody>{rows.map(r=><tr key={r.slug}><td>{r.name}<br/>{r.campus}</td><td>{r.cycle}<br/>{r.start_date} a {r.end_date}</td><td>{r.days?.join(', ')}<br/>{r.start_time?.slice(0,5)}–{r.end_time?.slice(0,5)}</td><td>{r.existing_id?'Ya existe':'Nuevo borrador'}</td></tr>)}</tbody></table></div><div className={s.actions}><button className={s.secondary} onClick={()=>go(2)} disabled={busy}>Volver</button><button disabled={busy||rows.every(r=>r.existing_id)} onClick={()=>void create()}>{busy?'Creando…':`Crear ${rows.filter(r=>!r.existing_id).length} cursos en borrador`}</button></div><p>Después completa el precio y revisa cada curso antes de publicarlo.</p></>}
   </section>
   <section className={s.panel}><h2>Cursos de {year}</h2>{!data.courses.length?<><p>Aún no hay cursos de {year}. Usa los pasos anteriores o crea uno nuevo.</p><a className={s.primaryLink} href="/admin/cursos/nuevo">+ Crear curso</a></>:data.courses.map(c=><div className={s.current} key={c.id}><div><strong>{c.name}</strong><br/>{c.cycle} · {c.campus}<br/>{money(c.price)} · {c.status==='published'?'Publicado':'Borrador'}</div><a href={'/admin/cursos/'+c.id}>Completar y publicar</a></div>)}</section>
  </>}
 </main>;
}
