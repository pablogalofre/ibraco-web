import {createHash} from 'node:crypto';
import {q10CourseStaff} from '@/app/lib/q10-course-admin-server';
import {q10CourseCatalog} from '@/app/lib/q10-course-catalog-server';
import {q10Draft,q10Cycle,q10Family,q10PeriodGroup,q10TemplateKey,q10PublicationErrors,q10MappingErrors,type Q10Course} from '@/app/lib/q10-course-rules';
function error(message:string,status=400){return Response.json({error:message},{status,headers:{'Cache-Control':'private, no-store','Vary':'Authorization'}});}
function response(value:any){return Response.json(value,{headers:{'Cache-Control':'private, no-store','Vary':'Authorization'}});}
async function context(req:Request){return q10CourseStaff(req);}
async function courses(db:any,year:number){const r=await db.from('courses').select('*',{count:'exact'}).eq('year',year).order('start_date',{ascending:false}).order('id',{ascending:false}).limit(1000);if(r.error)throw Error('No pudimos consultar los cursos.');if((r.count||0)>1000)throw Error('Hay más de 1000 cursos en ese año. No se preparará un catálogo incompleto.');return r.data as Q10Course[];}
function templates(rows:Q10Course[]){const seen=new Set<string>();return rows.filter(c=>{const key=q10TemplateKey(c);if(seen.has(key)||!q10Family(c.name))return false;seen.add(key);return true;});}
export async function GET(req:Request){let ctx;try{ctx=await context(req);}catch(e){return error((e as Error).message,403);}try{
 const year=Number(new URL(req.url).searchParams.get('year')||2027);if(!Number.isInteger(year)||year<2027||year>2035)return error('Año inválido.');
 const [catalog,current,previous]=await Promise.all([q10CourseCatalog(),courses(ctx.db,year),courses(ctx.db,year-1)]);
 return response({year,catalog,courses:current,templates:templates(previous.filter(c=>(c.status==='published'||c.status==='draft')))});
 }catch(e){return error((e as Error).message,503);}}
export async function POST(req:Request){
 if(req.headers.get('origin')!==new URL(req.url).origin||!req.headers.get('content-type')?.startsWith('application/json'))return error('Solicitud no permitida.',403);
 let ctx;try{ctx=await context(req);}catch(e){return error((e as Error).message,403);}try{
 const text=await req.text();if(text.length>30000)return error('Solicitud demasiado grande.');const b=JSON.parse(text);
 const catalog=await q10CourseCatalog();
 if(b.action==='validate'){
  const course=b.course as Q10Course;if(!course||typeof course!=='object')return error('Curso inválido.');
  const errors=course.status==='published'?q10PublicationErrors(course,catalog):q10MappingErrors(course,catalog,false);
  return response({ok:!errors.length,errors});
 }
 if(!['preview','create_drafts'].includes(b.action))return error('Acción inválida.');
 const year=Number(b.year);if(!Number.isInteger(year)||year<2027||year>2035)return error('Año inválido.');
 if(!Array.isArray(b.source_ids)||!Array.isArray(b.period_ids)||!b.source_ids.length||!b.period_ids.length||b.source_ids.length>100||b.period_ids.length>30)return error('Selecciona cursos base y períodos Q10.');
 const sourceIds=[...new Set(b.source_ids.map(Number))];const periodIds=[...new Set(b.period_ids.map(String))];
 const previous=await courses(ctx.db,year-1);const chosen=sourceIds.map(id=>previous.find(c=>c.id===id&&(c.status==='published'||c.status==='draft')));if(chosen.some(c=>!c))return error('Algún curso base ya no está disponible o no corresponde al año anterior.');
 const selected=periodIds.map(id=>catalog.periods.find(p=>p.value===id&&p.year===year));if(selected.some(p=>!p))return error('Algún período Q10 no corresponde al año elegido.');
 const groups=new Set<string>();for(const p of selected){const k=q10PeriodGroup(p!);if(groups.has(k))return error('Selecciona un solo código Q10 para cada ciclo. Hay períodos con el mismo nombre.');groups.add(k);}
 const drafts=[];const seen=new Set<string>();for(const c of chosen){const key=q10TemplateKey(c!);if(seen.has(key))continue;seen.add(key);for(const p of selected)if(q10Family(c!.name)===p!.family)drafts.push(q10Draft(c!,p!,catalog));}
 if(!drafts.length)return error('Los cursos base no corresponden a las modalidades de los períodos seleccionados.');if(drafts.length>500)return error('Prepara hasta 500 cursos por lote. Selecciona menos cursos base o períodos.');
 const current=await courses(ctx.db,year);
 const existing=(d:Q10Course)=>current.find(c=>c.slug===d.slug||(q10TemplateKey(c)===q10TemplateKey(d)&&Number(c.q10_period_id)===d.q10_period_id)||(q10Family(c.name)===q10Family(d.name)&&q10Cycle(c.cycle)===q10Cycle(d.cycle)&&c.campus===d.campus&&c.level===d.level&&c.start_time===d.start_time&&c.end_time===d.end_time&&JSON.stringify(c.days)===JSON.stringify(d.days)));
 const hash=createHash('sha256').update(JSON.stringify(drafts)).digest('hex');const rows=drafts.map(d=>({...d,existing_id:existing(d)?.id||null}));
 if(b.action==='preview')return response({rows,hash,year});
 if(b.hash!==hash)return error('La programación cambió desde la vista previa. Vuelve a preparar el lote.',409);
 const pending=rows.filter(r=>!r.existing_id).map(({existing_id,...d})=>d);
 if(!pending.length)return response({created:0,existing:rows.length});
 const saved=await ctx.db.from('courses').upsert(pending,{onConflict:'slug',ignoreDuplicates:true}).select('id');if(saved.error)return error('No fue posible crear los borradores. No se publicaron cursos ni se enviaron estudiantes a Q10.',503);
 return response({created:saved.data?.length||0,existing:rows.length-(saved.data?.length||0)});
 }catch(e){return error(e instanceof SyntaxError?'Solicitud inválida.':(e as Error).message);}}
