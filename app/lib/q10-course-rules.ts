export type Q10Option={value:string;label:string};
export type Q10Period=Q10Option&{name:string;year:number|null;cycle:number|null;family:string;start_date:string;end_date:string};
export type Q10Catalog={programs:Q10Option[];periods:Q10Period[];sitesJourneys:Q10Option[]};
export type Q10Course={id?:number;name?:string|null;cycle?:string|null;year?:number|null;campus?:string|null;modality?:string|null;level?:string|null;price?:number|null;start_date?:string|null;end_date?:string|null;start_time?:string|null;end_time?:string|null;days?:string[]|null;q10_program_code?:string|null;q10_period_id?:number|null;q10_site_journey_id?:number|null;status?:string|null;slug?:string;shift?:string|null;image_url?:string|null};
export function q10Text(v:unknown){return String(v??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();}
export function q10Family(v:unknown){const s=q10Text(v);if(s.includes('particular'))return 'particular';if(s.includes('sabad'))return 'sabados';if(s.includes('semi')&&s.includes('intens'))return 'semi';if(s.includes('intens')&&!s.includes('semi'))return 'intensivo';return '';}
export function q10Cycle(v:unknown){const m=q10Text(v).match(/(?:^| )ciclo (\d+)(?: |$)/);return m?Number(m[1]):/^\d+$/.test(String(v??''))?Number(v):null;}
export function q10PeriodGroup(p:Q10Period){return `${p.year}|${p.family||q10Text(p.name)}|${p.cycle??q10Text(p.name)}`;}
export function q10MappingErrors(c:Q10Course,cat:Q10Catalog,require=false){
 const errors:string[]=[];const hasAny=!!(c.q10_program_code||c.q10_period_id||c.q10_site_journey_id);
 if(!hasAny&&!require)return errors;
 if(!cat.programs.some(p=>p.value===String(c.q10_program_code||'')))errors.push('Selecciona un programa Q10 válido.');
 if(!cat.sitesJourneys.some(p=>p.value===String(c.q10_site_journey_id||'')))errors.push('Selecciona una sede-jornada Q10 válida.');
 const p=cat.periods.find(p=>p.value===String(c.q10_period_id||''));
 if(!p)errors.push('Selecciona un período Q10 válido.');
 else{
  if(!p.year||p.year!==Number(c.year))errors.push('El período Q10 debe corresponder al año del curso.');
  const family=q10Family(c.name);if(family&&p.family&&family!==p.family)errors.push('La modalidad académica del período Q10 no coincide con el curso.');
  const cycle=q10Cycle(c.cycle);if(cycle!==null&&p.cycle!==null&&cycle!==p.cycle)errors.push('El ciclo del período Q10 no coincide con el curso.');
  const pg=cat.programs.find(pg=>pg.value===String(c.q10_program_code));const pf=q10Family(pg?.label);if(pf&&p.family&&pf!==p.family)errors.push('El programa Q10 no coincide con la modalidad del período.');
  if(c.start_date&&p.start_date&&c.start_date.slice(0,10)<p.start_date)errors.push('El curso comienza antes del período Q10.');
  if(c.end_date&&p.end_date&&c.end_date.slice(0,10)>p.end_date)errors.push('El curso termina después del período Q10.');
 }
 return errors;
}
export function q10PublicationErrors(c:Q10Course,cat:Q10Catalog){
 const errors=q10MappingErrors(c,cat,true);
 if(!Number.isFinite(Number(c.price))||Number(c.price)<=0)errors.push('Registra el precio vigente antes de publicar.');
 if(!c.start_date||!c.end_date||c.end_date<c.start_date)errors.push('Revisa las fechas de inicio y fin.');
 if(!c.start_time||!c.end_time||c.end_time<=c.start_time)errors.push('Revisa el horario de clase.');
 if(!c.days?.length||!c.days.some(Boolean))errors.push('Selecciona los días de clase.');
 if(!c.campus)errors.push('Selecciona la sede o modalidad virtual.');
 return errors;
}
export function q10TemplateKey(c:Q10Course){return JSON.stringify([q10Text(c.name).replace(/\bciclo \d+\b/g,'').replace(/\b20\d{2}\b/g,'').trim(),q10Text(c.campus),q10Text(c.modality),q10Text(c.level),[...(c.days||[])].sort(),c.start_time,c.end_time,c.q10_program_code,c.q10_site_journey_id]);}
export function q10ProgramFor(c:Q10Course,cat:Q10Catalog){const current=cat.programs.find(p=>p.value===String(c.q10_program_code||''));if(current)return current.value;const family=q10Family(c.name);const choices=cat.programs.filter(p=>family&&q10Family(p.label)===family);return choices.length===1?choices[0].value:'';}
export function q10Draft(c:Q10Course,p:Q10Period,cat:Q10Catalog){
 if(!c.id||!p.year||!p.start_date||!p.end_date)throw Error('Faltan datos del curso base o del período.');
 const program=q10ProgramFor(c,cat);const site=c.q10_site_journey_id;
 if(!program||!cat.sitesJourneys.some(s=>s.value===String(site||'')))throw Error(`El curso base ${c.id} necesita programa y sede-jornada Q10. Corrígelo desde Editar curso.`);
 const cycle=p.cycle!==null?`Ciclo ${p.cycle}`:(c.cycle||p.name);
 const draft={slug:`q10-${p.year}-${p.value}-base-${c.id}`,name:c.name||p.name,cycle,year:p.year,campus:c.campus,modality:c.modality,shift:c.shift,level:c.level,days:c.days,start_time:c.start_time,end_time:c.end_time,start_date:p.start_date,end_date:p.end_date,price:0,capacity:null,status:'draft',image_url:c.image_url||null,q10_program_code:program,q10_period_id:Number(p.value),q10_site_journey_id:site};
 const errors=q10MappingErrors(draft,cat,true);if(errors.length)throw Error(errors.join(' '));return draft;
}
