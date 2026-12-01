# Portafolio · Carlos Julián Valenzuela García

Sitio de portafolio publicado con GitHub Pages: **https://one-step-at-a-time-dev.github.io/**

## Proyectos

| Proyecto | Demo | Tecnologías |
|---|---|---|
| **Lugares artísticos de La Candelaria**: mapa interactivo de más de 60 espacios culturales del centro histórico de Bogotá | [/lugares/](https://one-step-at-a-time-dev.github.io/lugares/) | HTML, CSS, JavaScript, Leaflet, OpenStreetMap, Google Sheets |
| **Artistas de La Candelaria**: archivo comunitario con fichas de artistas, obras y enlaces | [/artistas/](https://one-step-at-a-time-dev.github.io/artistas/) | Astro, TypeScript, JavaScript, Google Sheets, Netlify |
| **Seguimiento de metas por equipo**: tablero de avance, ranking, evolución semanal y calidad de datos | [/seguimiento/](https://one-step-at-a-time-dev.github.io/seguimiento/) | Google Apps Script, Google Sheets, JavaScript, SVG |

Estas son **versiones demostrativas**:

- *Lugares* usa una copia congelada de los datos; no consulta la hoja de cálculo en vivo.
- *Artistas* muestra artistas de ejemplo.
- *Seguimiento* reproduce la interfaz del sistema real con datos ficticios generados al azar; no contiene datos personales ni se conecta al sistema real.
- El **código fuente de los proyectos es privado**. Este repositorio solo contiene los archivos ya compilados que se publican.

Fotografías de los lugares: Wikimedia Commons. Mapa: © colaboradores de OpenStreetMap.

## Estructura

```
index.html      ← página principal del portafolio
lugares/        ← demo de Lugares artísticos de La Candelaria
artistas/       ← demo compilada (Astro) de Artistas de La Candelaria
seguimiento/    ← demo del sistema de seguimiento de metas por equipo
capturas/       ← imágenes de vista previa
.nojekyll       ← evita que GitHub Pages ignore la carpeta artistas/_astro
```
