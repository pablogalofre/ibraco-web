import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Sitio anterior temporalmente no disponible | IBRACO",
  robots: { index: false, follow: false },
};

export default function LegacySiteUnavailable() {
  return (
    <main style={{ maxWidth: 760, margin: "80px auto", padding: "32px 24px" }}>
      <img src="/assets/logos/logo-ibraco-clasico.svg" width="260" alt="IBRACO" />
      <h1 style={{ fontSize: "clamp(28px,5vw,40px)", lineHeight: 1.2, marginTop: 32 }}>
        El sitio anterior está temporalmente no disponible
      </h1>
      <p>Por seguridad, este enlace no abre el sitio anterior. Puedes continuar en nuestro portal de cursos o comunicarte con IBRACO.</p>
      <p>Si buscabas un documento institucional, solicítalo directamente a nuestro equipo.</p>
      <p><a href="/cursos">Volver a cursos</a></p>
      <p><a href="https://wa.me/573125841068" target="_blank" rel="noopener noreferrer">Contactar a IBRACO</a></p>
    </main>
  );
}
