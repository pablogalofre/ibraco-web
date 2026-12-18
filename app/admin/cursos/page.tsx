"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { displayCampusText } from "../../lib/campus-label";
import { supabase } from "../../../lib/supabase";
import {validateQ10Course} from "../../components/q10-course-fields";

type Course = {
  id: number;
  year?: number | null;
  price?: number | null;
  q10_program_code?: string | null;
  q10_period_id?: number | null;
  q10_site_journey_id?: number | null;
  name: string;
  cycle: string | null;
  status: string | null;
  shift: string | null;
  level: string | null;
  modality: string | null;
  campus: string | null;
  days: string[] | null;
  start_date: string | null;
  end_date: string | null;
  start_time: string | null;
  end_time: string | null;
  image_url: string | null;
};

function normalizeCourseName(name: string | null) {
  if (!name) return "Portugués";

  return name
    .replace(/Português/gi, "Portugués")
    .replace(/Portugues/gi, "Portugués");
}

function buildCourseTitle(course: Course) {
  const parts = [
    normalizeCourseName(displayCampusText(course.name)),
    course.modality,
    displayCampusText(course.campus),
    course.shift,
  ].filter(
    (value): value is string =>
      typeof value === "string" && value.trim().length > 0
  );

  return parts.join(" · ");
}

export default function AdminPage() {
  const router = useRouter();

  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedYear, setSelectedYear] = useState("2027");
  const years = Array.from(new Set([2027, ...courses.map(c => Number(c.year || c.start_date?.slice(0,4))).filter(Number.isFinite)])).sort((a,b)=>b-a);
  const visibleCourses = courses.filter(c => selectedYear === "all" || Number(c.year || c.start_date?.slice(0,4)) === Number(selectedYear));

  useEffect(() => {
    async function loadAdmin() {
     const {
  data: { session },
} = await supabase.auth.getSession();

if (!session) {
  router.replace("/admin/login");
  return;
}

const { data: adminProfile, error: profileError } =
  await supabase
    .from("admin_profiles")
    .select("can_courses, is_superadmin")
    .eq("user_id", session.user.id)
    .single();

if (
  profileError ||
  !adminProfile ||
  (!adminProfile.can_courses &&
    !adminProfile.is_superadmin)
) {
  router.replace("/admin");
  return;
}

const { data, error } = await supabase
  .from("courses")
  .select("*")
  .order("start_date", {
    ascending: true,
  });

      if (error) {
        console.error("Error cargando cursos:", error);
      }

      setCourses(data ?? []);
      setLoading(false);
    }

    loadAdmin();
  }, [router]);

  async function toggleCourseStatus(course: Course) {
    const newStatus =
      course.status === "published" ? "draft" : "published";

    if(newStatus==="published" && Number(course.year)>=2027){
      try{await validateQ10Course({...course,status:newStatus});}catch(e){alert(e instanceof Error?e.message:"Revisa precio y vinculación Q10.");return;}
    }
    const { error } = await supabase
      .from("courses")
      .update({ status: newStatus })
      .eq("id", course.id);

    if (error) {
      console.error("Error actualizando estado del curso:", error);
      alert("No fue posible cambiar el estado del curso.");
      return;
    }

    setCourses((currentCourses) =>
      currentCourses.map((item) =>
        item.id === course.id
          ? { ...item, status: newStatus }
          : item
      )
    );
  }

  async function deleteCourse(course: Course) {
    if (course.status === "published") {
      alert(
        "Primero debes despublicar este curso antes de eliminarlo."
      );
      return;
    }

    const confirmed = window.confirm(
      `¿Seguro que quieres eliminar "${normalizeCourseName(
        course.name
      )}"?\n\nEsta acción no se puede deshacer.`
    );

    if (!confirmed) return;

    const { count, error: ordersError } = await supabase
      .from("orders")
      .select("id", { count: "exact", head: true })
      .eq("course_id", course.id);

    if (ordersError) {
      console.error(
        "Error verificando órdenes del curso:",
        ordersError
      );
      alert(
        "No fue posible verificar si el curso tiene compras. No se eliminó nada."
      );
      return;
    }

    if ((count ?? 0) > 0) {
      alert(
        "Este curso ya tiene una compra u orden asociada y no se puede eliminar."
      );
      return;
    }

    const { error } = await supabase
      .from("courses")
      .delete()
      .eq("id", course.id);

    if (error) {
      console.error("Error eliminando curso:", error);
      alert("No fue posible eliminar el curso.");
      return;
    }

    setCourses((currentCourses) =>
      currentCourses.filter((item) => item.id !== course.id)
    );
  }

  async function handleLogout() {
    await supabase.auth.signOut();

    router.replace("/admin/login");
    router.refresh();
  }

  if (loading) {
    return (
      <main
        style={{
          minHeight: "100vh",
          background: "#f8f5e9",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontFamily: "Arial, sans-serif",
        }}
      >
        <strong>Cargando administración IBRACO...</strong>
      </main>
    );
  }

  return (
    <main
      style={{
        minHeight: "100vh",
        background: "#f8f5e9",
        padding: "50px 7%",
        fontFamily: "Arial, sans-serif",
      }}
    >
      <div
        style={{
          maxWidth: "1320px",
          margin: "0 auto",
        }}
      >
        {/* ENCABEZADO */}

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: "30px",
            marginBottom: "45px",
          }}
        >
          <div>
            <div
              style={{
                color: "#009c4b",
                fontWeight: 800,
                fontSize: "15px",
                marginBottom: "8px",
                textTransform: "uppercase",
              }}
            >
              Administración IBRACO
            </div>

            <h1
              style={{
                margin: 0,
                fontSize: "44px",
                lineHeight: 1,
                fontWeight: 900,
              }}
            >
              TIENDA DE CURSOS
            </h1>

            <p
              style={{
                fontSize: "18px",
                marginTop: "10px",
                marginBottom: 0,
              }}
            >
              Administra ciclos, horarios, precios y disponibilidad.
            </p>
          </div>

          <div
            style={{
              display: "flex",
              gap: "12px",
              flexWrap: "wrap",
            }}
          >
            <a href="/admin/cursos/nuevo" style={{background:"#009c4b",color:"#fff",textDecoration:"none",padding:"15px 25px",borderRadius:"30px",fontWeight:700}}>+ Crear curso</a>
            <a href="/admin/cursos/q10" style={{background:"#fff",color:"#12633f",border:"1px solid #12633f",textDecoration:"none",padding:"15px 25px",borderRadius:"30px",fontWeight:700}}>Reutilizar cursos del año anterior</a>
            <a
              href="/cursos"
              style={{
                background: "#111",
                color: "#fff",
                textDecoration: "none",
                padding: "15px 25px",
                borderRadius: "30px",
                fontWeight: 700,
              }}
            >
              Ver tienda
            </a>

            <button
              type="button"
              onClick={handleLogout}
              style={{
                background: "#fff",
                color: "#111",
                border: "1px solid #ccc",
                padding: "15px 25px",
                borderRadius: "30px",
                fontWeight: 700,
                cursor: "pointer",
              }}
            >
              Cerrar sesión
            </button>
          </div>
        </div>

        <div style={{marginBottom:24}}><label htmlFor="course-year" style={{fontWeight:700}}>Año de los cursos </label><select id="course-year" value={selectedYear} onChange={e=>setSelectedYear(e.target.value)} style={{padding:12,borderRadius:12,border:"1px solid #ccc",font:"inherit",background:"#fff"}}>{years.map(y=><option key={y} value={y}>{y}</option>)}<option value="all">Todos los años</option></select><p>Crea el curso, completa su precio y horario, y publícalo cuando esté listo.</p></div>
        {/* RESUMEN */}

        <div
          style={{
            display: "grid",
            gridTemplateColumns:
              "repeat(auto-fit, minmax(180px, 1fr))",
            gap: "15px",
            marginBottom: "30px",
          }}
        >
          <SummaryCard
            label="CURSOS CARGADOS"
            value={visibleCourses.length}
          />

          <SummaryCard
            label="PUBLICADOS"
            value={
              visibleCourses.filter(
                (course) => course.status === "published"
              ).length
            }
          />

          <SummaryCard
            label="BORRADORES"
            value={
              visibleCourses.filter(
                (course) => course.status === "draft"
              ).length
            }
          />
        </div>

        {/* CURSOS */}

        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "22px",
          }}
        >
          {!visibleCourses.length && <section style={{background:"#fff",padding:32,borderRadius:22}}><h2>No hay cursos {selectedYear === "all" ? "cargados" : `de ${selectedYear}`} todavía</h2><p>Puedes crear uno nuevo o reutilizar la información de un curso anterior. Los cursos anteriores se conservan.</p><p><a href="/admin/cursos/nuevo" style={{color:"#087a3e",fontWeight:700}}>Crear mi primer curso</a></p><a href="/admin/cursos/q10">Reutilizar cursos del año anterior</a></section>}
          {visibleCourses.map((course) => {
            const courseTitle = buildCourseTitle(course);

            return (
              <article
                key={course.id}
                style={{
                  background: "#fff",
                  borderRadius: "22px",
                  padding: "28px 32px",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  flexWrap: "wrap",
                  gap: "25px",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "18px",
                    flex: "1",
                  }}
                >
                  {course.image_url && (
                    <img
                      src={course.image_url}
                      alt={courseTitle || "Curso"}
                      style={{
                        width: "110px",
                        height: "80px",
                        objectFit: "cover",
                        borderRadius: "12px",
                        flexShrink: 0,
                      }}
                    />
                  )}

                  <div style={{ flex: 1 }}>
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        flexWrap: "wrap",
                        gap: "10px",
                        marginBottom: "6px",
                      }}
                    >
                      <span
                        style={{
                          color: "#009c4b",
                          fontWeight: 800,
                          textTransform: "uppercase",
                        }}
                      >
                        {course.year || course.start_date?.slice(0,4)} · {course.cycle}
                      </span>

                      <span
                        style={{
                          background:
                            course.status === "published"
                              ? "#dff5e8"
                              : "#eee",
                          color:
                            course.status === "published"
                              ? "#007b3d"
                              : "#555",
                          padding: "5px 9px",
                          borderRadius: "20px",
                          fontSize: "11px",
                          fontWeight: 800,
                          textTransform: "uppercase",
                        }}
                      >
                        {course.status === "published"
                          ? "Publicado"
                          : "Borrador"}
                      </span>
                    </div>

                    <h2
                      style={{
                        margin: "0 0 8px",
                        fontSize: "27px",
                        lineHeight: 1.15,
                      }}
                    >
                      {courseTitle}
                    </h2>

                    {course.level && (
                      <p
                        style={{
                          margin: "0 0 6px",
                          fontWeight: 700,
                        }}
                      >
                        {course.level}
                      </p>
                    )}

                    <p
                      style={{
                        margin: "0 0 6px",
                        fontSize: "16px",
                      }}
                    >
                      {course.start_date || "—"} —{" "}
                      {course.end_date || "—"}
                    </p>

                    {course.days &&
                      course.days.length > 0 && (
                        <p
                          style={{
                            margin: 0,
                            color: "#555",
                          }}
                        >
                          {course.days.join(", ")}
                          {" · "}
                          {course.start_time || ""}
                          {" – "}
                          {course.end_time || ""}
                        </p>
                      )}
                  </div>
                </div>

                <div
                  style={{
                    display: "flex",
                    gap: "10px",
                    alignItems: "center",
                    flexShrink: 0,
                    flexWrap: "wrap",
                  }}
                >
                  <button
                    type="button"
                    onClick={() =>
                      toggleCourseStatus(course)
                    }
                    style={{
                      background:
                        course.status === "published"
                          ? "#fff"
                          : "#009c4b",
                      color:
                        course.status === "published"
                          ? "#111"
                          : "#fff",
                      border:
                        course.status === "published"
                          ? "1px solid #ccc"
                          : "1px solid #009c4b",
                      padding: "14px 20px",
                      borderRadius: "30px",
                      fontSize: "14px",
                      fontWeight: 800,
                      cursor: "pointer",
                      flexShrink: 0,
                    }}
                  >
                    {course.status === "published"
                      ? "Despublicar"
                      : "Publicar"}
                  </button>

                  <a
                    href={`/admin/cursos/${course.id}`}
                    style={{
                      background: "#ffd800",
                      color: "#000",
                      textDecoration: "none",
                      padding: "14px 25px",
                      borderRadius: "30px",
                      fontSize: "15px",
                      fontWeight: 800,
                      flexShrink: 0,
                      display: "inline-block",
                    }}
                  >
                    Editar
                  </a>

                  <button
                    type="button"
                    onClick={() => deleteCourse(course)}
                    style={{
                      background: "#fff",
                      color: "#c62828",
                      border: "1px solid #c62828",
                      padding: "14px 20px",
                      borderRadius: "30px",
                      fontSize: "14px",
                      fontWeight: 800,
                      cursor: "pointer",
                      flexShrink: 0,
                    }}
                  >
                    Eliminar
                  </button>
                </div>
              </article>
            );
          })}
        </div>

        {/* CREAR */}

        <a
          href="/admin/cursos/nuevo"
          style={{
            display: "block",
            width: "100%",
            marginTop: "35px",
            background: "#009c4b",
            color: "#fff",
            textDecoration: "none",
            textAlign: "center",
            padding: "19px",
            borderRadius: "30px",
            fontSize: "17px",
            fontWeight: 800,
            boxSizing: "border-box",
          }}
        >
          + Crear nuevo curso
        </a>

        <p
          style={{
            textAlign: "center",
            color: "#777",
            fontSize: "13px",
            marginTop: "18px",
          }}
        >
          Panel administrativo · IBRACO
        </p>
      </div>
    </main>
  );
}

function SummaryCard({
  label,
  value,
}: {
  label: string;
  value: number;
}) {
  return (
    <div
      style={{
        background: "#fff",
        padding: "22px",
        borderRadius: "20px",
      }}
    >
      <div
        style={{
          fontSize: "13px",
          fontWeight: 700,
          color: "#666",
          marginBottom: "5px",
        }}
      >
        {label}
      </div>

      <strong style={{ fontSize: "32px" }}>
        {value}
      </strong>
    </div>
  );
}
