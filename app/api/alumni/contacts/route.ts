import {alumniStaff,alumniError} from "@/app/lib/alumni-server";
const years=[2022,2023,2024,2025,2026];
export const dynamic="force-dynamic";
export async function GET(req:Request){
 let db:Awaited<ReturnType<typeof alumniStaff>>["db"];
 try{({db}=await alumniStaff(req));}catch(e){return alumniError(e,403);}
 const params=new URL(req.url).searchParams;
 const cohort=Number(params.get("cohort")||2026);
 if(!years.includes(cohort))return alumniError(Error("Selecciona una formatura entre 2022 y 2026."));
 const page=Math.max(0,Math.min(10000,Math.trunc(Number(params.get("page"))||0)));
 const search=(params.get("q")||"").slice(0,80).replace(/[^\p{L}\p{N}@ .+-]/gu," ").trim();
 const filter=params.get("filter")||"all";
 if(!["all","review","no_email"].includes(filter))return alumniError(Error("Filtro inválido."));
 try{
  let query=db.from("ibraco_alumni_contacts").select("id,cohort,full_name,document,email,phone,source_rows,issues,sources,authorization_status",{count:"exact"}).eq("cohort",cohort);
  if(search)query=query.or(`full_name.ilike.%${search}%,email.ilike.%${search}%,document.ilike.%${search}%`);
  if(filter==="review")query=query.neq("issues","[]");
  if(filter==="no_email")query=query.eq("email","");
  const [result,counts]=await Promise.all([
   query.order("full_name").order("id").range(page*50,page*50+49),
   Promise.all(years.map(async year=>{const r=await db.from("ibraco_alumni_contacts").select("id",{count:"exact",head:true}).eq("cohort",year);if(r.error)throw Error();return {year,count:r.count||0};}))
  ]);
  if(result.error)throw Error();
  return Response.json({contacts:result.data||[],total:result.count||0,cohort,page,counts},{headers:{"Cache-Control":"private, no-store","Vary":"Authorization"}});
 }catch{return alumniError(Error("No pudimos cargar las formaturas. Revisa la instalación de CARGAR_BASES_PRIVADAS.sql."),503);}
}
