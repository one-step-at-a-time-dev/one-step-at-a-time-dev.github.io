/* Archivo de Artistas de La Candelaria
 *
 * Lee la hoja de Google (pestañas publicadas como CSV) y dibuja el inicio y las fichas.
 * Es JavaScript simple, sin compilar, a propósito:
 *  - se ejecuta antes de que la página se muestre, así el contenido ya está listo cuando
 *    el navegador hace la transición entre páginas (si no, la animación se corta);
 *  - cualquier persona puede leerlo y ajustarlo sin herramientas especiales.
 *
 * Primero dibuja con la copia guardada en el sitio y, apenas llega, con la versión más
 * reciente de la hoja.
 */
(function () {
  "use strict";

  const DATOS = JSON.parse(document.getElementById("datos-del-sitio").textContent);
  const BASE = DATOS.base.replace(/\/$/, "");
  const ruta = (camino) => BASE + camino;

  // ---------- Texto ----------

  /** Sin tildes ni mayúsculas, para que el buscador encuentre "paramo" en "Páramo". */
  const normalizar = (texto) =>
    String(texto ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();

  const e = (texto) =>
    String(texto ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

  // ---------- CSV ----------

  /** CSV estándar: comillas, comas y saltos de línea dentro de las celdas. */
  function leerCSV(texto) {
    const filas = [];
    let fila = [];
    let celda = "";
    let entreComillas = false;
    texto = String(texto ?? "").replace(/^﻿/, "");
    for (let i = 0; i < texto.length; i++) {
      const c = texto[i];
      if (entreComillas) {
        if (c === '"' && texto[i + 1] === '"') { celda += '"'; i++; }
        else if (c === '"') entreComillas = false;
        else celda += c;
      } else if (c === '"') entreComillas = true;
      else if (c === ",") { fila.push(celda); celda = ""; }
      else if (c === "\n" || c === "\r") {
        if (c === "\r" && texto[i + 1] === "\n") i++;
        fila.push(celda); filas.push(fila); fila = []; celda = "";
      } else celda += c;
    }
    if (celda || fila.length) { fila.push(celda); filas.push(fila); }
    return filas.filter((f) => f.some((v) => v.trim()));
  }

  // Los encabezados se reconocen aunque cambien tildes, mayúsculas, asteriscos o lo que va entre paréntesis.
  const CAMPOS = {
    "nombre": "nombre",
    "disciplina": "disciplina",
    "foto": "foto",
    "mostrar foto": "mostrar_foto",
    "publicar": "publicar",
    "oficio": "oficio",
    "nombre completo": "nombre_real",
    "en el barrio desde": "desde",
    "origen": "origen",
    "resumen": "resumen",
    "historia": "historia",
    "donde encontrar su obra": "donde",
    "horario o indicaciones": "detalle",
    "instagram": "instagram",
    "facebook": "facebook",
    "tiktok": "tiktok",
    "youtube": "youtube",
    "spotify": "spotify",
    "sitio web": "web",
    "correo": "correo",
    "color del zocalo": "color",
    "artista": "artista",
    "pie de foto": "pie",
    "titulo": "titulo",
    "enlace": "enlace",
  };

  const claveDe = (encabezado) =>
    CAMPOS[normalizar(encabezado).replace(/\(.*?\)|\*/g, "").replace(/\s+/g, " ").trim()];

  function filasDe(texto) {
    const [encabezados = [], ...filas] = leerCSV(texto);
    const claves = encabezados.map(claveDe);
    return filas.map((fila) => {
      const datos = {};
      claves.forEach((clave, j) => { if (clave) datos[clave] = (fila[j] ?? "").trim(); });
      return datos;
    });
  }

  // ---------- Fotos ----------

  const DRIVE = /drive\.google\.com\/(?:file\/d\/|open\?id=|uc\?(?:export=(?:view|download)&)?id=)([\w-]+)/i;

  /** Igual que en la página de lugares: un enlace de Drive se convierte en imagen directa. */
  function direccionDeFoto(valor) {
    const v = String(valor ?? "").trim();
    if (!v) return undefined;
    const drive = v.match(DRIVE);
    if (drive) return `https://lh3.googleusercontent.com/d/${drive[1]}`;
    if (/^https?:\/\//i.test(v)) return v;
    return ruta(`/imagenes/${v.replace(/^\/?imagenes\//i, "")}`);
  }

  /** Las fotos de Drive se piden ya reducidas al ancho que hace falta. */
  const esDeDrive = (url) => url.startsWith("https://lh3.googleusercontent.com/d/");
  const conAncho = (url, ancho) => (esDeDrive(url) ? `${url}=w${ancho}` : url);

  // ---------- Datos de cada artista ----------

  const COLORES = ["azul", "almagre", "ocre", "verde"];

  function numeroDe(texto) {
    let n = 0;
    for (const letra of texto) n = (n * 31 + letra.charCodeAt(0)) >>> 0;
    return n;
  }

  /** Año en texto libre: "1995", "aprox. 1995" o "1.995" (formato de número de la hoja). */
  const anio = (texto) =>
    texto?.match(/\b(1[6-9]\d\d|20\d\d)\b/)?.[1] ?? texto?.replace(/[.,\s]/g, "").match(/^(1[6-9]\d\d|20\d\d)$/)?.[1];

  const esSi = (texto) => ["si", "x", "true", "verdadero"].includes(normalizar(texto));

  const conProtocolo = (valor) => (/^https?:\/\//i.test(valor) ? valor : `https://${valor}`);
  const usuario = (valor) => valor.replace(/^@/, "");
  const esEnlace = (valor) => /^https?:\/\//i.test(valor) || /\.[a-z]{2,}\//i.test(valor);

  /** Lo que se escribió en la hoja (un @usuario o un enlace) convertido en enlaces listos. */
  function enlacesDeContacto(f) {
    const redes = [
      ["Instagram", f.instagram, (v) => (esEnlace(v) ? conProtocolo(v) : `https://instagram.com/${usuario(v)}`)],
      ["Facebook", f.facebook, (v) => (esEnlace(v) ? conProtocolo(v) : `https://facebook.com/${usuario(v)}`)],
      ["TikTok", f.tiktok, (v) => (esEnlace(v) ? conProtocolo(v) : `https://tiktok.com/@${usuario(v)}`)],
      ["YouTube", f.youtube, (v) => (esEnlace(v) ? conProtocolo(v) : `https://youtube.com/@${usuario(v)}`)],
      ["Spotify", f.spotify, conProtocolo],
      ["Sitio web", f.web, conProtocolo],
      ["Correo", f.correo, (v) => `mailto:${v.replace(/^mailto:/, "")}`],
    ];
    return redes.filter(([, valor]) => valor).map(([nombre, valor, aEnlace]) => ({ nombre, url: aEnlace(valor) }));
  }

  const SITIOS = [
    [/youtu\.?be/i, "YouTube", "Video"],
    [/vimeo/i, "Vimeo", "Video"],
    [/spotify/i, "Spotify", "Audio"],
    [/soundcloud/i, "SoundCloud", "Audio"],
    [/bandcamp/i, "Bandcamp", "Audio"],
  ];

  /** A partir del enlace deduce el sitio (YouTube, Spotify…) y si es audio o video. */
  function describirMedio(enlace) {
    const url = conProtocolo(enlace);
    const conocido = SITIOS.find(([patron]) => patron.test(url));
    if (conocido) return { url, sitio: conocido[1], tipo: conocido[2] };
    let sitio = "Enlace";
    try { sitio = new URL(url).hostname.replace(/^www\./, ""); } catch (error) {}
    return { url, sitio, tipo: "Enlace" };
  }

  const slug = (nombre) => normalizar(nombre).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "artista";

  /** Convierte las tres pestañas en la lista de artistas publicados, en orden alfabético. */
  function leerHoja(hoja) {
    const artistas = [];
    const usados = new Map();

    for (const f of filasDe(hoja.artistas)) {
      if (!f.nombre || normalizar(f.publicar) === "no") continue;
      const base = slug(f.nombre);
      const n = (usados.get(base) ?? 0) + 1;
      usados.set(base, n);
      const id = n === 1 ? base : `${base}-${n}`;
      artistas.push({
        id,
        nombre: f.nombre,
        nombreReal: f.nombre_real || undefined,
        disciplina: f.disciplina || "Otra",
        oficio: f.oficio || undefined,
        desde: anio(f.desde),
        origen: f.origen || undefined,
        resumen: f.resumen || undefined,
        historia: (f.historia ?? "").split(/\r?\n/).map((p) => p.trim()).filter(Boolean),
        // La foto solo se muestra si el artista lo autorizó en la columna «Mostrar foto».
        foto: esSi(f.mostrar_foto) ? direccionDeFoto(f.foto) : undefined,
        color: COLORES.includes(normalizar(f.color)) ? normalizar(f.color) : COLORES[numeroDe(id) % COLORES.length],
        donde: f.donde || undefined,
        detalle: f.detalle || undefined,
        contacto: enlacesDeContacto(f),
        obra: [],
        medios: [],
      });
    }

    // Obras y enlaces se asignan por el nombre elegido en la lista (si hay nombres repetidos, al primero).
    const porNombre = new Map();
    for (const a of artistas) if (!porNombre.has(normalizar(a.nombre))) porNombre.set(normalizar(a.nombre), a);

    for (const f of filasDe(hoja.obras)) {
      const artista = porNombre.get(normalizar(f.artista));
      const imagen = direccionDeFoto(f.foto);
      if (artista && imagen) artista.obra.push({ imagen, pie: f.pie || undefined });
    }
    for (const f of filasDe(hoja.enlaces)) {
      const artista = porNombre.get(normalizar(f.artista));
      if (artista && f.enlace) artista.medios.push({ titulo: f.titulo || f.enlace, ...describirMedio(f.enlace) });
    }

    return artistas.sort((a, b) => a.nombre.localeCompare(b.nombre, "es", { sensitivity: "base" }));
  }

  // ---------- La hoja en vivo ----------

  const GUARDADO = "hoja-artistas";

  async function traerHoja() {
    const fuentes = DATOS.fuentes ?? {};
    if (!fuentes.artistas) return null;
    const pedir = async (url) => {
      if (!url) return "";
      // Igual que en lugares: un parámetro distinto en cada visita evita copias viejas.
      const respuesta = await fetch(`${url}${url.includes("?") ? "&" : "?"}_=${Date.now()}`, {
        signal: AbortSignal.timeout(10000),
      });
      const texto = await respuesta.text();
      if (!respuesta.ok || /^\s*</.test(texto)) throw new Error(`La hoja respondió ${respuesta.status}`);
      return texto;
    };
    try {
      const [artistas, obras, enlaces] = await Promise.all([pedir(fuentes.artistas), pedir(fuentes.obras), pedir(fuentes.enlaces)]);
      // Freno de seguridad: una pestaña vacía o renombrada no deja el sitio en blanco.
      if (!leerHoja({ artistas, obras, enlaces }).length) return null;
      return { artistas, obras, enlaces };
    } catch (error) {
      console.warn("No se pudo leer la hoja de Google; se muestra la copia guardada.", error);
      return null;
    }
  }

  /**
   * Dibuja de inmediato con la copia más reciente que haya a mano (sin esperar a internet)
   * y, si la hoja trae cambios, vuelve a dibujar. `primera` indica si es el primer dibujo.
   */
  function conArtistas(dibujar) {
    let inicial = DATOS.respaldo;
    try {
      const guardado = sessionStorage.getItem(GUARDADO);
      if (guardado) inicial = JSON.parse(guardado);
    } catch (error) {}
    dibujar(leerHoja(inicial), true);

    traerHoja().then((reciente) => {
      if (!reciente) return;
      try { sessionStorage.setItem(GUARDADO, JSON.stringify(reciente)); } catch (error) {}
      if (JSON.stringify(reciente) !== JSON.stringify(inicial)) dibujar(leerHoja(reciente), false);
    });
  }

  // ---------- Cómo se dibujan la tarjeta y la ficha ----------

  const rutaFicha = (artista) => ruta(`/artista/?id=${encodeURIComponent(artista.id)}`);

  const PALABRAS_MENORES = new Set(["de", "del", "la", "las", "los", "el", "y", "e"]);

  /** Iniciales para las fichas sin foto: "Ana Lucía Bermúdez" → "AB", "Páramo" → "P". */
  function iniciales(nombre) {
    const palabras = nombre
      .split(/\s+/)
      .filter((palabra) => !PALABRAS_MENORES.has(palabra.toLowerCase()))
      .map((palabra) => palabra.replace(/^[^\p{L}\p{N}]+/u, ""))
      .filter(Boolean);
    if (!palabras.length) return "";
    return (palabras[0][0] + (palabras.length > 1 ? palabras[palabras.length - 1][0] : "")).toUpperCase();
  }

  const monograma = (artista) => `<span class="monograma" aria-hidden="true">${e(iniciales(artista.nombre))}</span>`;

  function imagen(url, anchos, tamanos, alt, prioridad) {
    const conjunto = esDeDrive(url) ? anchos.map((ancho) => `${conAncho(url, ancho)} ${ancho}w`).join(", ") : "";
    return `<img src="${e(conAncho(url, anchos[anchos.length - 1]))}"${conjunto ? ` srcset="${e(conjunto)}" sizes="${e(tamanos)}"` : ""}
      alt="${e(alt)}" loading="${prioridad ? "eager" : "lazy"}"${prioridad ? ' fetchpriority="high"' : ""} decoding="async" referrerpolicy="no-referrer">`;
  }

  /** Retrato o, si el artista no quiere foto, sus iniciales sobre la pared de su color. */
  function foto(artista, clase, anchos, tamanos, alt, prioridad) {
    const transicion = `view-transition-name: foto-${artista.id}`;
    return artista.foto
      ? `<div class="foto ${clase}" style="${transicion}" data-iniciales="${e(iniciales(artista.nombre))}">${imagen(artista.foto, anchos, tamanos, alt, prioridad)}</div>`
      : `<div class="foto foto--sin ${clase}" style="${transicion}">${monograma(artista)}</div>`;
  }

  /** Si una foto no carga (enlace roto o sin permiso en Drive), se muestran las iniciales en su lugar. */
  function cuidarFotos(raiz) {
    raiz.querySelectorAll(".foto[data-iniciales] > img").forEach((img) => {
      const reemplazar = () => {
        const marco = img.parentElement;
        marco.classList.add("foto--sin");
        marco.innerHTML = `<span class="monograma" aria-hidden="true">${e(marco.dataset.iniciales)}</span>`;
      };
      if (img.complete && img.naturalWidth === 0) reemplazar();
      else img.addEventListener("error", reemplazar, { once: true });
    });
  }

  function tarjeta(artista, orden) {
    const detalle = [artista.oficio ?? artista.disciplina, artista.desde && `desde ${artista.desde}`].filter(Boolean).join(" · ");
    const busqueda = normalizar([artista.nombre, artista.nombreReal, artista.disciplina, artista.oficio].filter(Boolean).join(" "));
    return `<li data-disciplina="${e(artista.disciplina)}" data-busqueda="${e(busqueda)}" style="--i: ${Math.min(orden, 11)}">
      <a class="tarjeta z-${artista.color}" href="${e(rutaFicha(artista))}">
        ${foto(artista, "tarjeta-foto", [400, 800], "(max-width: 760px) 46vw, 300px", "")}
        <div class="zocalo" style="view-transition-name: zocalo-${artista.id}">
          <span class="tarjeta-nombre">${e(artista.nombre)}</span>
          <span class="tarjeta-flecha" aria-hidden="true">→</span>
        </div>
        ${detalle ? `<p class="tarjeta-meta">${e(detalle)}</p>` : ""}
      </a>
    </li>`;
  }

  function ficha(a, anterior, siguiente) {
    const etiqueta = [a.disciplina, a.oficio].filter(Boolean).join(" · ");
    const textoZocalo = a.desde ? `En La Candelaria desde ${a.desde}` : "La Candelaria";
    const zocalo = (clase, nombreEtiqueta) =>
      `<${nombreEtiqueta} class="${clase}" style="view-transition-name: zocalo-${a.id}"><span class="rotulo">${e(textoZocalo)}</span></${nombreEtiqueta}>`;

    const datos = [
      ["Nombre completo", a.nombreReal],
      ["Disciplina", a.disciplina],
      ["Oficio", a.oficio],
      ["En el barrio desde", a.desde],
      ["Origen", a.origen],
    ].filter(([, valor]) => valor);
    const contacto = a.contacto.map((red) => `<a href="${e(red.url)}" rel="noopener">${e(red.nombre)}</a>`).join(" · ");

    const cabeza = `
      <div class="ficha-cabeza${a.foto ? "" : " ficha-cabeza--sin-foto"}">
        ${a.foto ? `
          <figure class="retrato">
            ${foto(a, "", [600, 1000, 1400], "(max-width: 760px) 100vw, 45vw", `Retrato de ${a.nombre}`, true)}
            <h1 class="titulo-foto">${e(a.nombre)}</h1>
            ${zocalo("zocalo", "figcaption")}
          </figure>` : ""}
        <div class="ficha-intro">
          ${etiqueta ? `<p class="rotulo">${e(etiqueta)}</p>` : ""}
          ${a.foto ? "" : `<h1>${e(a.nombre)}</h1>${zocalo("zocalo ficha-zocalo", "p")}`}
          ${a.resumen ? `<p class="entrada">${e(a.resumen)}</p>` : ""}
          ${a.donde ? `
            <div class="placa">
              <span class="rotulo">Dónde encontrar su obra</span>
              <p class="placa-cuerpo"><strong>${e(a.donde)}</strong>${a.detalle ? `<span>${e(a.detalle)}</span>` : ""}</p>
            </div>` : ""}
          ${datos.length || contacto ? `
            <dl class="datos">
              ${datos.map(([nombre, valor]) => `<div><dt class="rotulo">${nombre}</dt><dd>${e(valor)}</dd></div>`).join("")}
              ${contacto ? `<div><dt class="rotulo">Contacto</dt><dd>${contacto}</dd></div>` : ""}
            </dl>` : ""}
        </div>
      </div>`;

    const historia = a.historia.length ? `
      <section class="seccion">
        <h2>Su historia</h2>
        <div class="prosa">${a.historia.map((parrafo) => `<p>${e(parrafo)}</p>`).join("")}</div>
      </section>` : "";

    const obra = a.obra.length ? `
      <section class="seccion seccion--ancha">
        <h2>Obra</h2>
        <div class="galeria">
          ${a.obra.map((o) => `
            <figure>
              ${imagen(o.imagen, [500, 1000, 1500], "(max-width: 760px) 100vw, 33vw", o.pie ?? `Obra de ${a.nombre}`)}
              ${o.pie ? `<figcaption>${e(o.pie)}</figcaption>` : ""}
            </figure>`).join("")}
        </div>
      </section>` : "";

    const medios = a.medios.length ? `
      <section class="seccion">
        <h2>Escuchar y ver</h2>
        <ul class="medios">
          ${a.medios.map((m) => `
            <li><a href="${e(m.url)}" rel="noopener">
              <span class="rotulo medio-tipo">${e(m.tipo)}</span>
              <span class="medio-titulo">${e(m.titulo)}</span>
              <span class="medio-sitio">${e(m.sitio)} ↗</span>
            </a></li>`).join("")}
        </ul>
      </section>` : "";

    const vecino = (otro, rotulo) => `
      <a class="vecino z-${otro.color}" href="${e(rutaFicha(otro))}">
        <span class="rotulo">${rotulo}</span>
        <span class="vecino-barra"></span>
        <span class="vecino-nombre">${e(otro.nombre)}</span>
      </a>`;
    const vecinos = anterior && siguiente
      ? `<nav class="vecinos" aria-label="Otros artistas">${vecino(anterior, "← Anterior")}${vecino(siguiente, "Siguiente →")}</nav>`
      : "";

    const corregir = DATOS.correo
      ? `<p class="actualizado">¿Algo está mal o desactualizado? <a href="mailto:${e(DATOS.correo)}?subject=${e(encodeURIComponent(`Corrección de la ficha: ${a.nombre}`))}">Corregir esta ficha</a></p>`
      : "";

    return `<article>${cabeza}${historia}${obra}${medios}</article>${vecinos}${corregir}`;
  }

  // ---------- Página de inicio ----------

  function inicio() {
    const rejilla = document.getElementById("rejilla");
    const chipsCaja = document.getElementById("chips");
    const buscar = document.getElementById("buscar");
    const conteo = document.getElementById("conteo");
    const resumen = document.getElementById("resumen");
    const vacio = document.getElementById("vacio");
    const cantidad = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;
    let disciplina = "";

    function aplicar(animar) {
      const tarjetas = [...rejilla.querySelectorAll(":scope > li")];
      const texto = normalizar(buscar.value);
      let visibles = 0;
      for (const t of tarjetas) {
        const coincide =
          (!disciplina || t.dataset.disciplina === disciplina) && (!texto || (t.dataset.busqueda ?? "").includes(texto));
        t.hidden = !coincide;
        if (coincide) t.style.setProperty("--i", String(Math.min(visibles++, 11)));
      }
      const total = tarjetas.length;
      conteo.textContent = visibles === total ? cantidad(total, "artista", "artistas") : `${visibles} de ${total} artistas`;
      vacio.hidden = visibles > 0;

      // Volver a pintar los zócalos al cambiar de filtro; al escribir, no.
      rejilla.classList.remove("pintando");
      if (animar) {
        void rejilla.offsetWidth;
        rejilla.classList.add("pintando");
      }
    }

    function elegir(valor) {
      // Tras la pantalla de carga, los zócalos ya no esperan a la cortina.
      document.documentElement.classList.remove("con-cortina");
      disciplina = valor;
      chipsCaja.querySelectorAll(".chip").forEach((chip) => chip.setAttribute("aria-pressed", String(chip.dataset.valor === valor)));
    }

    function dibujar(artistas, primera) {
      const porDisciplina = new Map();
      for (const a of artistas) porDisciplina.set(a.disciplina, (porDisciplina.get(a.disciplina) ?? 0) + 1);
      const disciplinas = [...porDisciplina].sort(([a], [b]) => a.localeCompare(b, "es"));
      if (disciplina && !porDisciplina.has(disciplina)) disciplina = "";

      resumen.textContent = `${cantidad(artistas.length, "artista", "artistas")} · ${cantidad(disciplinas.length, "disciplina", "disciplinas")}`;
      chipsCaja.innerHTML = [["", artistas.length], ...disciplinas]
        .map(([nombre, n]) => `<button type="button" class="chip" data-valor="${e(nombre)}" aria-pressed="${nombre === disciplina}">${e(nombre || "Todas")}<span class="chip-n">${n}</span></button>`)
        .join("");
      rejilla.innerHTML = artistas.map(tarjeta).join("");
      cuidarFotos(rejilla);
      aplicar(primera);
    }

    chipsCaja.addEventListener("click", (evento) => {
      const chip = evento.target.closest(".chip");
      if (!chip) return;
      elegir(chip.dataset.valor ?? "");
      aplicar(true);
    });

    buscar.addEventListener("input", () => aplicar(false));

    document.getElementById("limpiar").addEventListener("click", () => {
      buscar.value = "";
      elegir("");
      aplicar(true);
    });

    conArtistas(dibujar);
  }

  // ---------- Ficha de un artista ----------

  function fichaDeArtista() {
    const principal = document.getElementById("ficha");
    const caja = document.getElementById("contenido-ficha");
    const id = new URLSearchParams(location.search).get("id") ?? "";

    function dibujar(artistas) {
      const i = artistas.findIndex((a) => a.id === id);
      if (i < 0) {
        document.title = `Ficha no encontrada · ${DATOS.nombreSitio}`;
        caja.innerHTML = `
          <div class="pagina">
            <div class="pagina-cabeza"><p class="rotulo">Ficha no encontrada</p><h1>Esta ficha no existe o ya no está publicada</h1></div>
            <div class="prosa pagina-cuerpo"><p>Puede que el nombre del artista haya cambiado o que su ficha se haya retirado del archivo.</p>
            <p><a href="${e(ruta("/"))}">Ver todos los artistas</a></p></div>
          </div>`;
        return;
      }
      const a = artistas[i];
      const n = artistas.length;
      const anterior = n > 1 ? artistas[(i - 1 + n) % n] : undefined;
      const siguiente = n > 1 ? artistas[(i + 1) % n] : undefined;

      document.title = `${a.nombre} · ${DATOS.nombreSitio}`;
      document.querySelector('meta[name="description"]')?.setAttribute("content", a.resumen ?? `${a.nombre}. ${a.disciplina}.`);
      principal.className = `contenedor z-${a.color}`;
      caja.innerHTML = ficha(a, anterior, siguiente);
      cuidarFotos(caja);
    }

    conArtistas(dibujar);
  }

  window.Archivo = { inicio, ficha: fichaDeArtista };
})();
