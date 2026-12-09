import type { NextConfig } from "next";

// Protección temporal: el sitio anterior no debe recibir visitas desde este portal.
// Las secciones pendientes permanecen sin publicar y llevan al catálogo disponible.
const nextConfig: NextConfig = {
  async redirects() {
    const pendingSections = ["sedes", "cultura", "empresas", "alumni"];
    return [
      { source: "/", destination: "/cursos", permanent: false },
      ...pendingSections.map(section => ({
        source: `/${section}/:path*`,
        destination: "/cursos",
        permanent: false,
      })),
    ];
  },
};

export default nextConfig;
