import {q10CourseCatalog} from '@/app/lib/q10-course-catalog-server';
export const dynamic='force-dynamic';
export async function GET(){try{return Response.json({ok:true,...await q10CourseCatalog()},{headers:{'Cache-Control':'no-store'}});}catch{return Response.json({ok:false,error:'No fue posible consultar los catálogos de Q10. Intenta nuevamente.'},{status:503,headers:{'Cache-Control':'no-store'}});}}
