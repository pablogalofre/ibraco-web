import {createHmac} from 'node:crypto';
import {alumniBody,alumniDb,alumniOrigin,alumniError} from '@/app/lib/alumni-server';
import {alumniRequest} from '@/app/lib/alumni-validation';
export async function POST(req:Request){try{
  alumniOrigin(req);const raw=await alumniBody(req);if(raw.website)return Response.json({ok:true},{status:202});
  const v=alumniRequest(raw);const ip=(req.headers.get('x-vercel-forwarded-for')||req.headers.get('x-forwarded-for')||'unknown').split(',')[0].trim();
  const secret=process.env.SUPABASE_SERVICE_ROLE_KEY;if(!secret)throw Error('Alumni no está disponible por ahora.');
  const hash=createHmac('sha256',secret).update('alumni:'+ip).digest('hex');
  const {error}=await alumniDb().rpc('submit_ibraco_alumni_request',{p_id:v.id,p_type:v.request_type,p_name:v.full_name,p_email:v.email,p_city:v.city,p_year:v.study_year,p_interests:v.interests,p_ip_hash:hash});
  if(error){if(error.message?.includes('ALUMNI_RATE_LIMIT'))return alumniError(Error('Recibimos varias solicitudes. Intenta más tarde.'),429);throw Error('No pudimos guardar tu solicitud. Intenta nuevamente o contacta a IBRACO.');}
  return Response.json({ok:true},{status:202,headers:{'Cache-Control':'no-store'}});
}catch(e){return alumniError(e);}}
