import {createClient} from '@supabase/supabase-js';
import {alumniUrl} from './alumni-validation';
export function alumniDb() {
  const url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.SUPABASE_SERVICE_ROLE_KEY;
  if(!url||!key)throw Error('Alumni no está disponible por ahora. Contacta a IBRACO.');
  return createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}});
}
export function alumniOrigin(req:Request) {const o=req.headers.get('origin');if(!o||o!==new URL(req.url).origin||!req.headers.get('content-type')?.startsWith('application/json'))throw Error('Solicitud no permitida.');}
export async function alumniBody(req:Request) {if(Number(req.headers.get('content-length')||0)>12000)throw Error('Solicitud demasiado grande.');const s=await req.text();if(s.length>12000)throw Error('Solicitud demasiado grande.');return JSON.parse(s);}
export function alumniError(e:unknown,status=400){return Response.json({error:e instanceof Error?e.message:'No fue posible completar la solicitud.'},{status,headers:{'Cache-Control':'no-store'}});}
export async function alumniStaff(req:Request){
  const token=req.headers.get('authorization')?.replace(/^Bearer /,'')||'';
  if(!token)throw Error('Inicia sesión como administrador.');
  const db=alumniDb();const {data:{user},error}=await db.auth.getUser(token);if(error||!user)throw Error('Inicia sesión como administrador.');
  const key=process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;if(!key)throw Error('Falta la configuración pública.');
  const scoped=createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!,key,{auth:{persistSession:false,autoRefreshToken:false},global:{headers:{Authorization:'Bearer '+token}}});
  const {data:p,error:pe}=await scoped.from('admin_profiles').select('is_superadmin,can_content,can_events').eq('user_id',user.id).single();
  if(pe||!p||!(p.is_superadmin||p.can_content||p.can_events))throw Error('No tienes permisos para gestionar Alumni.');
  return {db,user};
}
export async function alumniCatalog(db=alumniDb()) {
  const {data,error}=await db.from('ibraco_alumni_resources').select('id,kind,title,description,url,event_slug,mode,position').eq('published',true).order('position').order('updated_at',{ascending:false}).limit(200);
  if(error)throw Error('No pudimos cargar la programación de Alumni.');
  const slugs=(data||[]).filter(r=>r.kind==='encuentro').map(r=>r.event_slug);
  const today=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Bogota',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
  let events:any[]=[];
  if(slugs.length){const r=await db.from('events').select('slug,event_date,start_time,end_time,venue,address,image_url,registration_type,price').in('slug',slugs).eq('status','published').gte('event_date',today).order('event_date');if(r.error)throw Error('No pudimos cargar los próximos encuentros.');events=r.data||[];}
  const encounters=(data||[]).filter(r=>r.kind==='encuentro').flatMap(r=>{const e=events.find(e=>e.slug===r.event_slug);return e?[{id:r.id,title:r.title,description:r.description,mode:r.mode,date:e.event_date,time:e.start_time,venue:e.venue,image:alumniUrl(e.image_url),url:'/eventos/'+encodeURIComponent(e.slug),registration_type:e.registration_type,price:e.price}]:[];}).sort((a,b)=>a.date.localeCompare(b.date)||String(a.time||'').localeCompare(String(b.time||'')));
  const media=(data||[]).filter(r=>r.kind!=='encuentro').flatMap(r=>{const url=alumniUrl(r.url);return url?[{id:r.id,kind:r.kind,title:r.title,description:r.description,url}]:[];});
  return {encounters,media};
}
