import PromotionEntry from "../components/promotion-entry";
import CourseTracking from "../components/course-tracking";
import { displayCampusText } from "../lib/campus-label";
import { programs, filterCourses, courseListUrl, type Course } from "../lib/course-catalog";
import "./cursos.css";
import { supabase } from "../../lib/supabase";
export const dynamic = "force-dynamic";
export const revalidate = 0;
const WHATSAPP_URL = "https://wa.me/573125841068";
const learningLevels = [
  {
    level: "A1",
    name: "Nivel 1",
    description: "Comprende y usa expresiones cotidianas básicas.",
  },
  {
    level: "A2",
    name: "Niveles 2 y 3",
    description: "Comunícate en situaciones habituales y conocidas.",
  },
  {
    level: "B1",
    name: "Niveles 4 y 5",
    description:
      "Comprende y participa en conversaciones cada vez más amplias.",
  },
  {
    level: "B2",
    name: "Niveles 6 y 7",
    description:
      "Usa el portugués con fluidez para fines personales y profesionales.",
  },
];
function formatDate(date: string | null) {
  if (!date) return "";
  return new Intl.DateTimeFormat("es-CO", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${date}T00:00:00Z`));
}
function formatPrice(price: number | null) {
  if (!price) return "Precio por confirmar";
  return new Intl.NumberFormat("es-CO", {
    style: "currency",
    currency: "COP",
    maximumFractionDigits: 0,
  }).format(price);
}
function formatTime(time: string | null) {
  if (!time) return "";
  return time.slice(0, 5);
}
/*
 * La tienda está en español.
 * Si el nombre viene de la base de datos escrito en portugués,
 * aquí corregimos únicamente la palabra Português → Portugués.
 */
function normalizeCourseName(name: string | null) {
  if (!name) return "Portugués";
  return name
    .replace(/Português/gi, "Portugués")
    .replace(/Portugues/gi, "Portugués");
}
/*
 * Todos los cursos se muestran con el mismo criterio:
 * Curso · Modalidad · Sede · Jornada
 *
 * Ejemplo:
 * Portugués Semi Intensivo · Presencial · Centro · Mañana
 */
function buildCourseTitle(course: Course) {
  const courseName = normalizeCourseName(displayCampusText(course.name))
    .replace(/^Portugués\s*/i, "")
    .trim();
  const parts = [
    courseName ? `Curso ${courseName}` : "Curso",
    course.modality,
    displayCampusText(course.campus),
    course.shift,
  ].filter(
    (value): value is string =>
      typeof value === "string" && value.trim().length > 0
  );
  return parts.join(" · ");
}
export default async function CursosPage({ searchParams }: { searchParams: Promise<{ sede?: string | string[]; modalidad?: string | string[]; programa?: string | string[] }> }) {
  const params = await searchParams;
  const filters = {
    sede: typeof params.sede === "string" ? params.sede.slice(0, 80) : "",
    modalidad: typeof params.modalidad === "string" ? params.modalidad.slice(0, 80) : "",
    programa: typeof params.programa === "string" ? params.programa.slice(0, 80) : "",
  };
  const { data, error } = await supabase
    .from("courses")
    .select("*")
    .eq("status", "published")
    .order("start_date", { ascending: true });
  const allCourses: Course[] = error ? [] : data ?? [];
  const courses = filterCourses(allCourses, filters);
  const activeFilters = Object.values(filters).some(Boolean);
  if (error) {
    console.error("Error cargando cursos:", error);
  }
  const entryLinks = (
    <nav className="courses-entry-list" aria-label="Accesos principales">
      <a href="#cursos-disponibles"><svg className="courses-entry-icon" aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none"><path d="M4 8h16M4 16h16" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" /></svg><span>Cursos disponibles</span></a>
      <a href="/promociones"><svg className="courses-entry-icon" aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none"><path d="M4 8h16M4 16h16" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" /></svg><span>Promociones y paquetes</span></a>
      <a href="/nivelacion"><svg className="courses-entry-icon" aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none"><path d="M4 8h16M4 16h16" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" /></svg><span>Examen de nivelación</span></a>
      <a href="/agenda-cultural"><svg className="courses-entry-icon" aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none"><path d="M4 8h16M4 16h16" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" /></svg><span>Agenda cultural</span></a>
      <span className="courses-entry-soon" aria-disabled="true"><svg className="courses-entry-icon" aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none"><path d="M4 8h16M4 16h16" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" /></svg><span>Tienda IBRACO</span><small>Próximamente</small></span>
    </nav>
  );
  return (
    <>
        <CourseTracking context={{
          campus: allCourses.some(c => c.campus === filters.sede) ? filters.sede : "",
          modality: ["Presencial", "Virtual", ...allCourses.map(c => c.modality)].includes(filters.modalidad) ? filters.modalidad : "",
          program: programs.some(p => p.slug === filters.programa) ? filters.programa : "",
          results: error ? null : courses.length,
        }} />
        <style>{`
          .courses-page-hero {
            min-height: 620px !important;
            padding: 100px 7vw 76px !important;
            align-items: center;
          }
          .courses-page-hero-content {
            width: 100%;
            max-width: 950px;
            text-align: left !important;
          }
          .courses-page-hero-content h1 {
            max-width: 900px;
            margin: 16px 0 28px;
            font-size: clamp(44px, 6vw, 88px) !important;
            line-height: 1.03 !important;
            letter-spacing: -0.055em !important;
            text-align: left !important;
            overflow-wrap: normal;
            word-break: normal;
          }
          .courses-page-hero-content p {
            max-width: 730px;
            font-size: clamp(17px, 1.6vw, 21px);
            line-height: 1.5;
            text-align: left !important;
          }
          .courses-page-hero {display:grid;grid-template-columns:minmax(0,1.5fr) minmax(290px,1fr);gap:clamp(32px,5vw,86px);}
          .courses-page-hero-content {min-width:0;max-width:760px;}
          .courses-page-hero-content h1 {font-size:clamp(44px,5.2vw,80px) !important;}
          .courses-entry-panel {position:relative;z-index:2;width:100%;max-width:350px;justify-self:end;}
          .courses-entry-title {margin:0 0 18px;font-size:18px !important;line-height:1.4 !important;text-transform:none !important;font-weight:800;color:#fff;letter-spacing:.02em;}
          .courses-entry-list {display:grid;gap:10px;}
          .courses-entry-list a,.courses-entry-soon {display:flex;align-items:center;justify-content:flex-start;gap:12px;box-sizing:border-box;min-height:50px;padding:12px 21px;border:1px solid rgba(255,255,255,.7);border-radius:999px;background:rgba(255,255,255,.94);color:#123f31;font-size:15px;font-weight:600;line-height:1.4;text-decoration:none;text-align:left;box-shadow:none;}
          .courses-entry-icon {flex:0 0 18px;color:inherit;}
          .courses-entry-list a>span {font:inherit;color:inherit;min-width:0;}
          .courses-entry-list a:nth-child(1) {background:#009c4b;color:#fff;border-color:#009c4b;}
          .courses-entry-list a:nth-child(2) {background:#ffe400;color:#123f31;border-color:#ffe400;}
          .courses-entry-list a:nth-child(3) {background:#fff;color:#123f31;border-color:#fff;}
          .courses-entry-list a:nth-child(4) {background:#125c40;color:#fff;border-color:#125c40;}
          .courses-entry-list a:hover {filter:brightness(.95);outline:1px solid rgba(255,255,255,.7);outline-offset:2px;}
          .courses-entry-list a:focus-visible,.courses-entry-mobile summary:focus-visible {outline:3px solid #ffe400;outline-offset:5px;}
          .courses-entry-soon {background:rgba(255,255,255,.55);color:#405349;border-color:rgba(255,255,255,.45);flex-wrap:nowrap;}
          .courses-entry-soon small {font-size:10px;font-weight:500;margin-left:auto;}
          .courses-entry-mobile {display:none;}
          #cursos-disponibles {scroll-margin-top:140px;}
          @media(max-width:900px){
            .courses-page-hero {grid-template-columns:minmax(0,1fr);gap:28px;}
            .courses-entry-panel {max-width:100%;justify-self:stretch;}
            .courses-entry-desktop {display:none;}
            .courses-entry-mobile {display:block;border-radius:6px;background:rgba(255,255,255,.94);padding:6px;}
            .courses-entry-mobile summary {display:flex;align-items:center;justify-content:space-between;gap:12px;cursor:pointer;list-style:none;padding:16px;color:#123f31;font-size:17px;font-weight:600;}
            .courses-entry-mobile summary::-webkit-details-marker {display:none;}
            .courses-entry-mobile summary::after {content:'＋';font-size:24px;}
            .courses-entry-mobile[open] summary::after {content:'−';}
            .courses-entry-mobile nav {padding:6px;}
            .courses-entry-list a,.courses-entry-soon {font-size:15px;min-height:50px;}
          }
          .courses-live-grid {
            display: grid !important;
            grid-template-columns: repeat(3, minmax(0, 1fr)) !important;
            align-items: stretch;
            gap: 24px;
          }
          .ibraco-course-card {
            min-width: 0;
            width: 100%;
            text-align: left !important;
          }
          .ibraco-course-card-body {
            padding: 24px;
            display: flex;
            flex: 1;
            flex-direction: column;
            justify-content: space-between;
            gap: 24px;
            min-width: 0;
          }
          .ibraco-course-card-title {
            font-size: clamp(20px, 1.8vw, 26px);
            line-height: 1.22;
            margin: 0;
            overflow-wrap: anywhere;
            text-align: left !important;
          }
          .ibraco-course-facts {
            display: flex;
            flex-direction: column;
            gap: 11px;
            margin-top: 22px;
          }
          .ibraco-course-fact {
            display: block !important;
            margin: 0 !important;
            font-size: 15px;
            line-height: 1.5;
            text-align: left !important;
            white-space: normal !important;
            overflow-wrap: anywhere;
          }
          .ibraco-course-fact strong {
            display: inline;
            font-weight: 800;
            margin-right: 6px;
          }
          .ibraco-course-badges {
            display: flex;
            flex-wrap: wrap;
            align-items: center;
            justify-content: flex-start !important;
            gap: 10px;
            margin-bottom: 18px;
          }
          .ibraco-course-badges > span { max-width: 100%; }
          .ibraco-course-card .btn { white-space: normal; }
          @media (max-width: 1100px) {
            .courses-live-grid { grid-template-columns: repeat(2, minmax(0, 1fr)) !important; }
            .ibraco-course-card-body { padding: 22px; }
          }
          @media (max-width: 700px) {
            .courses-page-hero {
              min-height: auto !important;
              padding: 70px 6vw 62px !important;
            }
            .courses-page-hero-content h1 {
              font-size: clamp(38px, 9.5vw, 58px) !important;
              line-height: 1.04 !important;
            }
            .courses-live-grid { grid-template-columns: minmax(0, 1fr) !important; gap: 18px; }
            .ibraco-course-card-body { padding: 20px; }
            .ibraco-course-card-title { font-size: 23px; }
            .whatsapp-float {
              max-width: calc(100vw - 24px);
              font-size: 13px !important;
              padding: 11px 14px !important;
              right: 12px !important;
              bottom: 12px !important;
            }
          }
        `}</style>
      
      <main className="inner-page" style={{ paddingTop: 126 }}>
        <section className="courses-page-hero">
          <div className="courses-page-hero-overlay" />
          <div className="courses-page-hero-content">
            <div className="eyebrow">
              <span className="dot" />
              Oferta académica IBRACO
            </div>
            <h1>Encuentra tu curso de portugués</h1>
            <p>
              Elige el horario y la modalidad que mejor se adapten a tu ritmo
              de vida. Aprende portugués con IBRACO, donde lengua y cultura no
              se separan.
            </p>
            <div className="hero-actions">
              <a
                href={WHATSAPP_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-secondary courses-hero-secondary"
                data-cta="whatsapp-asesor-hero" data-course-event="catalog_whatsapp" data-surface="hero"
                style={{ backgroundColor: "#ffffff", color: "#171717", borderColor: "#ffffff" }}
              >
                Hablar con un asesor
              </a>
            </div>
            <div className="courses-hero-trust">
              <span>✓ Presencial en Bogotá</span>
              <span>✓ Virtual en vivo</span>
              <span>✓ Ruta completa hasta B2</span>
            </div>
          </div>
          <aside className="courses-entry-panel" aria-label="Explora IBRACO">
            <div className="courses-entry-desktop">
              <h2 className="courses-entry-title">¿Qué estás buscando?</h2>
              {entryLinks}
            </div>
            <details className="courses-entry-mobile">
              <summary>¿Qué estás buscando?</summary>
              {entryLinks}
            </details>
          </aside>
        </section>
        {/* CURSOS REALES DESDE SUPABASE */}
        <section
          id="cursos-disponibles"
          style={{
            padding: "80px 7%",
            background: "#f8f5e9",
          }}
        >
          <div
            style={{
              maxWidth: "1320px",
              margin: "0 auto",
            }}
          >
            <div
              style={{
                maxWidth: "750px",
                marginBottom: "40px",
              }}
            >
              <span
                style={{
                  color: "#009c4b",
                  fontWeight: 800,
                  textTransform: "uppercase",
                  fontSize: "14px",
                }}
              >
                Matrículas abiertas
              </span>
              <h2
                style={{
                  fontSize: "42px",
                  margin: "8px 0 0",
                  lineHeight: 1.05,
                }}
              >
                Cursos disponibles
              </h2>
              <PromotionEntry/>
            </div>
            <form data-course-search action="/cursos#cursos-disponibles" method="get" className="qa-filters">
              <label>Sede<select name="sede" defaultValue={filters.sede}><option value="">Todas las sedes</option>{Array.from(new Set([...allCourses.map(c => c.campus), filters.sede].filter((v): v is string => Boolean(v)))).map(value => <option key={value} value={value}>{displayCampusText(value)}</option>)}</select></label>
              <label>Modalidad<select name="modalidad" defaultValue={filters.modalidad}><option value="">Todas las modalidades</option>{Array.from(new Set(["Presencial", "Virtual", ...allCourses.map(c => c.modality), filters.modalidad].filter((v): v is string => Boolean(v)))).map(value => <option key={value} value={value}>{displayCampusText(value)}</option>)}</select></label>
              <label>Programa<select name="programa" defaultValue={filters.programa}><option value="">Todos los programas</option>{programs.map(p => <option key={p.slug} value={p.slug}>{p.title}</option>)}{filters.programa && !programs.some(p => p.slug === filters.programa) && <option value={filters.programa}>{filters.programa}</option>}</select></label>
              <button className="btn btn-primary" type="submit">Buscar cursos</button>
              {activeFilters && <a href="/cursos#cursos-disponibles" className="text-link">Quitar filtros</a>}
            </form>
            <p className="qa-summary" role="status">{error ? "No pudimos consultar la programación. Intenta nuevamente." : `${courses.length} cursos encontrados`}{activeFilters ? ` · ${[displayCampusText(filters.sede), filters.modalidad, programs.find(p => p.slug === filters.programa)?.title || filters.programa].filter(Boolean).join(" · ")}` : ""}</p>
            {courses.length === 0 ? (
              <div
                style={{
                  background: "#fff",
                  padding: "35px",
                  borderRadius: "24px",
                }}
              >
                <h3 style={{ marginTop: 0 }}>
                  {error ? "No pudimos cargar los cursos" : activeFilters ? "No hay cursos publicados para esta selección" : "Próximamente nuevas fechas"}
                </h3>
                <p>
                  Estamos preparando la siguiente programación de cursos.
                  Puedes hablar con nuestro equipo para recibir información.
                </p>
                <a
                  href={WHATSAPP_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-yellow"
                  data-cta="whatsapp-asesor-sin-cursos" data-course-event="catalog_whatsapp" data-surface="empty"
                >
                  Hablar con un asesor
                </a>
              </div>
            ) : (
              <div className="courses-live-grid">
                {courses.map((course) => {
                  const courseTitle = buildCourseTitle(course);
                  return (
                    <article
                      key={course.id}
                      className="ibraco-course-card"
                      style={{
                        background: "#fff",
                        borderRadius: "24px",
                        overflow: "hidden",
                        display: "flex",
                        flexDirection: "column",
                        justifyContent: "space-between",
                        minHeight: "0",
                      }}
                    >
                      {course.image_url ? (
                        <div
                          style={{
                            width: "100%",
                            overflow: "hidden",
                            background: "#eee",
                            padding: "16px",
                            boxSizing: "border-box",
                          }}
                        >
                          <img
                            src={course.image_url}
                            alt={courseTitle}
                            style={{
                              width: "100%",
                              maxWidth: "520px",
                              maxHeight: "320px",
                              objectFit: "contain",
                              height: "auto",
                              display: "block",
                              margin: "0 auto",
                            }}
                          />
                        </div>
                      ) : (
                        <div
                          style={{
                            width: "100%",
                            height: "240px",
                            background: "#009c4b",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            padding: "30px",
                            boxSizing: "border-box",
                          }}
                        >
                          <div
                            style={{
                              color: "#fff",
                              fontSize: "26px",
                              fontWeight: 900,
                              textAlign: "center",
                            }}
                          >
                            IBRACO
                          </div>
                        </div>
                      )}
                      <div className="ibraco-course-card-body">
                        <div>
                          <div className="ibraco-course-badges">
                            <span
                              style={{
                                color: "#009c4b",
                                fontSize: "14px",
                                fontWeight: 800,
                                textTransform: "uppercase",
                              }}
                            >
                              {course.cycle || "Portugués IBRACO"}
                            </span>
                            {course.modality && (
                              <span
                                style={{
                                  background: "#f1f1f1",
                                  padding: "6px 10px",
                                  borderRadius: "20px",
                                  fontSize: "12px",
                                  fontWeight: 700,
                                }}
                              >
                                {course.modality}
                              </span>
                            )}
                          </div>
                          <h3 className="ibraco-course-card-title">
                            {courseTitle}
                          </h3>
                          <div className="ibraco-course-facts">
                            {course.start_date && (
                              <p className="ibraco-course-fact"><strong>Inicio:</strong> {formatDate(course.start_date)}</p>
                            )}
                            {course.end_date && (
                              <p className="ibraco-course-fact"><strong>Finaliza:</strong> {formatDate(course.end_date)}</p>
                            )}
                            {course.days && course.days.length > 0 && (
                              <p className="ibraco-course-fact"><strong>Días:</strong> {course.days.join(", ")}</p>
                            )}
                            {(course.start_time || course.end_time) && (
                              <p className="ibraco-course-fact">
                                <strong>Horario:</strong> {formatTime(course.start_time)}
                                {course.start_time && course.end_time ? " – " : ""}
                                {formatTime(course.end_time)}
                              </p>
                            )}
                            {course.campus && (
                              <p className="ibraco-course-fact"><strong>Sede:</strong> {displayCampusText(course.campus)}</p>
                            )}
                            {course.level && (
                              <p className="ibraco-course-fact"><strong>Nivel:</strong> {course.level}</p>
                            )}
                          </div>
                        </div>
                        <div
                          style={{
                            borderTop: "1px solid #eee",
                            paddingTop: "22px",
                            marginTop: "28px",
                          }}
                        >
                          <div
                            style={{
                              fontSize: "25px",
                              fontWeight: 900,
                              marginBottom: "17px",
                            }}
                          >
                            {formatPrice(course.price)}
                          </div>
                          <a
                            data-course-event="course_detail_click" data-course-id={course.id}
                            href={`/cursos/${encodeURIComponent(course.slug)}`}
                            className="btn btn-yellow"
                            style={{
                              width: "100%",
                              textAlign: "center",
                              boxSizing: "border-box",
                            }}
                          >
                            Ver detalles del curso
                          </a>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        </section>
        {/* PROGRAMAS INSTITUCIONALES */}
        <section className="courses-introduction">
          <div className="section-header">
            <h2>Elige tu camino</h2>
            <p>
              Conoce las distintas modalidades de formación de IBRACO y
              encuentra la alternativa que mejor se adapte a tus objetivos.
            </p>
          </div>
        </section>
        <section id="programas" className="courses-program-grid">
          {programs.map((program) => {
            return (
              <article
                className="courses-program-card"
                key={program.title}
              >
                <div
                  className="courses-program-image"
                  style={{
                    backgroundImage: `url("${program.image}")`,
                    backgroundPosition: program.imagePosition,
                  }}
                >
                  <div className="courses-program-image-overlay" />
                  <span className="courses-program-eyebrow">
                    {program.eyebrow}
                  </span>
                </div>
                <div className="courses-program-content">
                  <h2>{program.title}</h2>
                  <p>{program.description}</p>
                  <div className="courses-program-actions">
                    <a
                      data-course-event="program_click" data-program={program.slug}
                      href={`/cursos/programas/${program.slug}`}
                      className="text-link"
                    >
                      Conocer programa →
                    </a>
                    <a
                      data-course-event="availability_click" data-program={program.slug}
                      href={courseListUrl({ programa: program.slug })}
                      className="btn btn-yellow"
                    >
                      Ver disponibilidad
                    </a>
                  </div>
                </div>
              </article>
            );
          })}
        </section>
        <section className="courses-format-section">
          <div className="courses-format-image" />
          <div className="courses-format-content">
            <span className="alumni-tag">Presencial y virtual</span>
            <h2>La misma experiencia IBRACO, estés donde estés</h2>
            <p>
              Estudia presencialmente en nuestras sedes de Bogotá o conéctate
              en vivo desde cualquier ciudad. En ambas modalidades encuentras
              profesores, metodología, acompañamiento y cultura IBRACO.
            </p>
            <div className="courses-format-actions">
              <a href="/sedes" className="btn btn-yellow">
                Conocer las sedes
              </a>
              <a href="#cursos-disponibles" className="btn btn-secondary">
                Ver cursos
              </a>
            </div>
          </div>
        </section>
        <section className="courses-academic-route">
          <div className="section-header">
            <h2>Tu ruta de aprendizaje</h2>
            <p>
              El programa regular está organizado en siete niveles y conduce
              progresivamente desde un nivel inicial hasta B2.
            </p>
          </div>
          <div className="courses-level-grid">
            {learningLevels.map((item, index) => (
              <article className="courses-level-card" key={item.level}>
                <span className="courses-level-number">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <strong>{item.level}</strong>
                <h3>{item.name}</h3>
                <p>{item.description}</p>
              </article>
            ))}
          </div>
        </section>
        <section className="courses-level-purchase">
          <div className="courses-level-purchase-content">
            <span className="alumni-tag">¿Ya sabes portugués?</span>
            <h2>Mide en qué nivel estás</h2>
            <p>
              Compra el examen de nivelación, presenta la prueba escrita y
              agenda posteriormente la entrevista oral.
            </p>
            <div className="courses-level-purchase-actions">
              <a
                href="/nivelacion"
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-primary"
              >
                Consultar examen
              </a>
              <a
                href="/nivelacion"
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-secondary"
              >
                Cómo funciona
              </a>
            </div>
          </div>
          <div className="courses-level-purchase-image" />
        </section>
        <section className="inner-cta">
          <h2>Elige tu curso y matricúlate</h2>
          <p>
            Revisa las opciones disponibles, selecciona modalidad, horario y
            sede, y continúa tu proceso de matrícula con IBRACO.
          </p>
          <div className="hero-actions courses-final-actions">
            <a
              href={WHATSAPP_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-secondary"
              data-cta="whatsapp-asesor-final" data-course-event="catalog_whatsapp" data-surface="final"
              style={{ backgroundColor: "#ffffff", color: "#171717", borderColor: "#ffffff" }}
            >
              Hablar con un asesor
            </a>
          </div>
        </section>
      </main>
      <footer>
        <div className="footer-brand">
          <img
            src="/assets/logos/logo-ibraco-clasico.svg"
            alt="IBRACO Instituto de Cultura Brasil Colombia"
          />
          <p>
            Instituto de Cultura Brasil Colombia. Portugués, cultura brasileña
            y comunidad.
          </p>
        </div>
        <div>
          <h4>Estudia</h4>
          <a href="/cursos">Cursos</a>
          <a href="/sedes">Sedes</a>
          <a href="/empresas">Empresas</a>
        </div>
        <div>
          <h4>Vive Brasil</h4>
          <a href="/cultura">Cultura</a>
          <a href="/agenda-cultural">Agenda cultural</a>
          <a href="/alumni">Alumni</a>
        </div>
        <div>
          <h4>Descubre</h4>
          <a href="/blog">Blog</a>
          <a href="/blog/travessias">Travessias</a>
          <a
            href="/nivelacion"
            target="_blank"
            rel="noopener noreferrer"
          >
            Mide en qué nivel estás
          </a>
          <a
            href={WHATSAPP_URL}
            data-course-event="catalog_whatsapp" data-surface="footer"
            target="_blank"
            rel="noopener noreferrer"
          >
            WhatsApp
          </a>
        </div>
      </footer>
      <a
        className="whatsapp-float"
        href={WHATSAPP_URL}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Habla con nosotros por WhatsApp"
        data-cta="whatsapp-flotante"
        style={{
          width: "auto", height: "auto", minHeight: 54,
          padding: "12px 18px", borderRadius: 999,
          display: "inline-flex", alignItems: "center", gap: 9,
          fontSize: 15, fontWeight: 800, lineHeight: 1.1,
          textDecoration: "none", whiteSpace: "nowrap",
          right: 18, bottom: 18, background: "#128C4A", color: "#ffffff"
        }}
      >
        <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="currentColor">
          <path d="M20.52 3.48A11.85 11.85 0 0 0 12.05 0C5.45 0 .07 5.37.07 11.98c0 2.11.55 4.17 1.59 5.99L0 24l6.19-1.62a11.96 11.96 0 0 0 5.86 1.49h.01c6.6 0 11.98-5.37 11.98-11.98a11.9 11.9 0 0 0-3.52-8.41ZM12.06 21.84c-1.8 0-3.57-.48-5.11-1.39l-.37-.22-3.67.96.98-3.58-.24-.37a9.9 9.9 0 0 1-1.52-5.26c0-5.49 4.46-9.95 9.95-9.95a9.88 9.88 0 0 1 7.03 2.92 9.87 9.87 0 0 1 2.91 7.04c0 5.49-4.46 9.95-9.96 9.95Zm5.46-7.46c-.3-.15-1.77-.87-2.04-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.95 1.17-.17.2-.35.22-.65.07-.3-.15-1.26-.46-2.39-1.47-.88-.79-1.47-1.77-1.64-2.07-.17-.3-.02-.46.13-.61.14-.13.3-.35.45-.52.15-.18.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.62-.92-2.22-.24-.58-.48-.5-.67-.51h-.57c-.2 0-.52.07-.8.37-.27.3-1.05 1.02-1.05 2.49 0 1.47 1.07 2.89 1.22 3.09.15.2 2.11 3.22 5.11 4.51.71.31 1.27.49 1.71.62.72.23 1.38.2 1.9.12.58-.09 1.77-.72 2.02-1.42.25-.7.25-1.3.17-1.42-.07-.12-.27-.2-.57-.35Z"/>
        </svg>
        <span>Habla con nosotros</span>
      </a>
    </>
  );
}
