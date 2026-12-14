export const ALUMNI_INTERESTS = { charlas: 'Charlas y conversaciones', conferencias: 'Conferencias', podcasts: 'Podcasts y entrevistas', grabaciones: 'Grabaciones de encuentros' } as const;
export const ALUMNI_KINDS = { encuentro: 'Encuentro', podcast: 'Podcast', entrevista: 'Entrevista', grabacion: 'Grabación' } as const;
export const ALUMNI_PRIVACY = 'IBRACO utilizará tu nombre, correo, ciudad, año de estudio e intereses para gestionar tu vínculo con Alumni y las invitaciones que solicites. Los datos no se publican. Puedes solicitar su actualización o dejar de recibir invitaciones desde este formulario o escribiendo al equipo de IBRACO.';
export function alumniUrl(value: unknown): string | null {
  if (typeof value !== 'string' || value.length > 1500 || /[\\\u0000-\u0020\u007f]/.test(value)) return null;
  if (/^\/(?!\/)/.test(value)) return value;
  try { const u = new URL(value); const host = u.hostname.toLowerCase().replace(/\.+$/, '');
    if (u.protocol !== 'https:' || u.username || u.password || host === 'ibraco.org.co' || host.endsWith('.ibraco.org.co')) return null;
    return u.href;
  } catch { return null; }
}
export function alumniRequest(value: any) {
  if (!value || typeof value !== 'object' || value.consent !== true || !/^[a-f0-9-]{36}$/i.test(value.id || '') || !['join','update','unsubscribe'].includes(value.request_type)) throw Error('Revisa los datos y acepta el aviso de privacidad.');
  const full_name = typeof value.full_name === 'string' ? value.full_name.trim() : '';
  const email = typeof value.email === 'string' ? value.email.trim().toLowerCase() : '';
  const city = typeof value.city === 'string' ? value.city.trim() : '';
  const year = value.study_year === '' || value.study_year == null ? null : Number(value.study_year);
  const interests: string[] = Array.isArray(value.interests) ? [...new Set<string>(value.interests)] : [];
  if (full_name.length < 3 || full_name.length > 160 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254 || city.length > 100 || (year !== null && (!Number.isInteger(year) || year < 1900 || year > new Date().getFullYear())) || interests.some(i => !Object.hasOwn(ALUMNI_INTERESTS,i)) || (value.request_type !== 'unsubscribe' && !interests.length)) throw Error('Revisa nombre, correo, año e intereses.');
  return {id:value.id.toLowerCase(),request_type:value.request_type,full_name,email,city,study_year:year,interests:value.request_type === 'unsubscribe' ? [] : interests};
}
export function alumniResource(value: any) {
  if (!value || !Object.hasOwn(ALUMNI_KINDS,value.kind) || typeof value.title !== 'string' || value.title.trim().length < 3 || value.title.length > 180 || typeof value.description !== 'string' || value.description.length > 1500) throw Error('Revisa el título y la descripción.');
  const mode = value.mode || 'Presencial'; const position = Number(value.position || 0);
  if (!['Presencial','Virtual','Híbrido'].includes(mode) || !Number.isInteger(position) || position < 0 || position > 9999) throw Error('Revisa modalidad y orden.');
  const event_slug = value.kind === 'encuentro' ? String(value.event_slug || '') : '';
  const url = value.kind === 'encuentro' ? '' : alumniUrl(value.url);
  if ((value.kind === 'encuentro' && (!/^[a-zA-Z0-9_-]{1,200}$/.test(event_slug))) || url === null) throw Error('Selecciona un evento o un enlace https válido.');
  return {kind:value.kind,title:value.title.trim(),description:value.description.trim(),mode,position,event_slug,url,published:value.published === true};
}
