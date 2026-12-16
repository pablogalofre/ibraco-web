import {createClient} from '@supabase/supabase-js';
export async function q10CourseStaff(req:Request){
 const token=req.headers.get('authorization')?.replace(/^Bearer /,'')||'';
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.SUPABASE_SERVICE_ROLE_KEY,pub=process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
 if(!token)throw Error('Inicia sesión en Administración.');if(!url||!key||!pub)throw Error('Falta la configuración del servidor.');
 const db=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}});
 const {data:{user},error}=await db.auth.getUser(token);if(error||!user)throw Error('Inicia sesión en Administración.');
 const scoped=createClient(url,pub,{auth:{persistSession:false,autoRefreshToken:false},global:{headers:{Authorization:'Bearer '+token}}});
 const profile=await scoped.from('admin_profiles').select('is_superadmin,can_courses').eq('user_id',user.id).single();
 if(profile.error||!profile.data||!(profile.data.is_superadmin||profile.data.can_courses))throw Error('No tienes permisos para administrar cursos.');
 return {db,user};
}
