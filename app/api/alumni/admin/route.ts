import {alumniBody,alumniStaff,alumniOrigin,alumniError} from '@/app/lib/alumni-server';
import {alumniResource} from '@/app/lib/alumni-validation';
export async function GET(req:Request){try{const {db}=await alumniStaff(req);const page=Math.max(0,Math.min(10000,Math.trunc(Number(new URL(req.url).searchParams.get('page'))||0)));
  const [r,s,e]=await Promise.all([db.from('ibraco_alumni_resources').select('*').order('position').limit(500),db.from('ibraco_alumni_requests').select('id,request_type,full_name,email,city,study_year,interests,created_at,status,review_note,reviewed_at').order('created_at',{ascending:false}).range(page*50,page*50+50),db.from('events').select('slug,name,event_date,status').order('event_date',{ascending:false}).limit(500)]);
  if(r.error||s.error||e.error)throw Error('No fue posible consultar Alumni. Revisa que se haya ejecutado INSTALAR_ALUMNI.sql.');
  return Response.json({resources:r.data,requests:(s.data||[]).slice(0,50),hasMore:(s.data||[]).length>50,events:e.data},{headers:{'Cache-Control':'no-store'}});
}catch(e){return alumniError(e,403);}}
export async function POST(req:Request){try{alumniOrigin(req);const b=await alumniBody(req);const {db,user}=await alumniStaff(req);
  if(b.action==='save'){
    const v=alumniResource(b.resource);if(v.kind==='encuentro'){const e=await db.from('events').select('slug').eq('slug',v.event_slug).maybeSingle();if(e.error||!e.data)throw Error('El evento seleccionado no existe.');}
    const id=b.resource.id,version=Number(b.resource.version||0);if(id&&!/^[a-f0-9-]{36}$/.test(id))throw Error('Recurso inválido.');
    const payload={...v,updated_by:user.id,updated_at:new Date().toISOString(),version:version+1};
    const q=id?db.from('ibraco_alumni_resources').update(payload).eq('id',id).eq('version',version):db.from('ibraco_alumni_resources').insert(payload);const r=await q.select('id');if(r.error||!r.data?.length)throw Error('No se guardó. Actualiza la página por si hubo otra edición.');
  }else if(b.action==='review'){
    if(!/^[a-f0-9-]{36}$/.test(b.id||'')||!['verified','closed'].includes(b.status)||typeof b.note!=='string'||b.note.trim().length<10||b.note.length>1000)throw Error('Registra cómo verificaste la solicitud (mínimo 10 caracteres).');
    const r=await db.from('ibraco_alumni_requests').update({status:b.status,review_note:b.note.trim(),reviewed_by:user.id,reviewed_at:new Date().toISOString()}).eq('id',b.id).eq('status','received').select('id');if(r.error||!r.data?.length)throw Error('No se actualizó; la solicitud puede haber sido revisada.');
  }else throw Error('Acción inválida.');
  return Response.json({ok:true},{headers:{'Cache-Control':'no-store'}});
}catch(e){return alumniError(e);}}
