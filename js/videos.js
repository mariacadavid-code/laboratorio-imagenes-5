// Videos sobre IA para las misiones. NINGUNO se muestra hasta que la docente lo apruebe:
// para mostrar uno, cambia `aprobado: false` por `aprobado: true` y publica.
// Lista revisada el 30-nov-2026 (ver 5°/videos-para-aprobar.md).
// Los de YouTube se cargan con el modo de privacidad (youtube-nocookie) solo cuando el estudiante toca "Ver video",
// con subtítulos en español activados y sin videos sugeridos de otros canales.
import { h } from "./util.js";

export const VIDEOS = [
  { n: 1, mision: 1, aprobado: false, yt: "Ok-xpKjKp2g", titulo: "¿Cómo funciona la IA? (introducción)", fuente: "Code.org", dur: "1:30", subs: true },
  { n: 2, mision: 1, aprobado: false, yt: "OeU5m6vRyCk", titulo: "¿Qué es el aprendizaje automático?", fuente: "Code.org", dur: "2:56", subs: true },
  { n: 7, mision: 1, aprobado: false, mp4: "https://nemdigitalstorage.blob.core.windows.net/nem-main/archivos/2024/02/26/Inteligencia_artificial.mp4", titulo: "¿Qué es la inteligencia artificial?", fuente: "SEP México", dur: "1:27" },
  { n: 8, mision: 1, aprobado: false, mp4: "https://nemdigitalstorage.blob.core.windows.net/nem-main/archivos/2024/04/29/0927_al_1029.mp4", titulo: "¿Qué es la IA? Y sus 4 habilidades", fuente: "SEP México", dur: "1:51" },
  { n: 3, mision: 10, aprobado: false, yt: "x2mRoFNm22g", titulo: "Datos de entrenamiento y sesgo", fuente: "Code.org", dur: "2:40", subs: true },
  { n: 4, mision: 10, aprobado: false, yt: "ng4c1g3COfs", titulo: "El impacto de la IA en la sociedad", fuente: "Code.org", dur: "1:56", subs: true },
  { n: 5, mision: 14, aprobado: false, yt: "X994dDnmRmY", titulo: "¿La IA tiene creatividad e imaginación?", fuente: "Code.org", dur: "5:17", subs: true },
  { n: 6, mision: 14, aprobado: false, yt: "2hXG8v8p0KM", titulo: "¿Cómo \"ve\" una computadora?", fuente: "Code.org", dur: "6:24", subs: true },
];

const embedUrl = (id) => `https://www.youtube-nocookie.com/embed/${id}?cc_load_policy=1&cc_lang_pref=es&hl=es&rel=0&modestbranding=1&playsinline=1&autoplay=1`;

function videoCard(v) {
  const frame = h("div", { class: "video-frame" });
  const play = h("button", { type: "button", class: "video-play", "aria-label": `Ver video: ${v.titulo}` },
    h("span", { class: "video-play-icon", "aria-hidden": "true" }, "▶"), h("span", {}, "Ver video"));
  play.addEventListener("click", () => {
    frame.replaceChildren(v.yt
      ? h("iframe", { src: embedUrl(v.yt), title: v.titulo, allow: "autoplay; encrypted-media; picture-in-picture; fullscreen", allowfullscreen: true, loading: "lazy", referrerpolicy: "strict-origin-when-cross-origin" })
      : h("video", { src: v.mp4, controls: true, autoplay: true, preload: "none", playsinline: true }));
  });
  frame.append(play);
  return h("article", { class: "video-card" },
    frame,
    h("div", { class: "video-info" },
      h("b", {}, `🎬 ${v.titulo}`),
      h("span", { class: "muted small" }, `${v.fuente} · ${v.dur}${v.subs ? " · inglés con subtítulos en español" : " · en español"}`)));
}

// Sección de videos aprobados de una misión (o null si no hay ninguno aprobado).
export function videosFor(missionId) {
  const list = VIDEOS.filter((v) => v.aprobado && v.mision === missionId);
  if (!list.length) return null;
  return h("section", { class: "card videos" },
    h("h2", {}, list.length > 1 ? "🎬 Videos" : "🎬 Video"),
    h("p", { class: "muted small" }, "Míralos con audífonos. Si no ves los subtítulos, toca el botón CC."),
    h("div", { class: "video-grid" }, list.map(videoCard)));
}
