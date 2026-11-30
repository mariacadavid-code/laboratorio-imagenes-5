// Misión "La IA de Honti": un simulador de IA de imágenes.
// El estudiante arma el prompt tocando fichas (una por paso) y la escena cambia en vivo.
// Si un paso falta o es vago, la "IA" adivina y se equivoca, a propósito, para que se vea por qué sirve cada paso.
// Todo se dibuja con figuras SVG simples: no usa internet ni imágenes de afuera.
import { h, put, rng } from "./util.js";
import { buddy } from "./honti.js";
import { listenButton } from "./a11y.js";
import { STEPS, EJEMPLOS, frase } from "./ejemplos.js";
import { S, mState, customProgress } from "./state.js";

// Animales con datos para los 7 pasos (los otros dos tienen campos vacíos a propósito).
export const SIM_IDS = ["oso", "aguila", "delfin", "manati", "danta"];
const GOAL = 3;          // imágenes perfectas con animales distintos para completar la misión
const PTS_PERFECT = 20;  // puntos por cada animal nuevo con imagen perfecta

// Cómo dibuja la "IA" cada dato correcto.
export const LOOK = {
  oso: { hab: "andes", mode: "ground", pal: { main: "#1f1f1f", second: "#efe0bd" } },
  aguila: { hab: "selva", mode: "branch", pal: { main: "#8f9399", second: "#ffffff", band: "#1f1f1f" } },
  delfin: { hab: "amazonia", mode: "water", pal: { main: "#f0a3b6", second: "#f8ccd6" } },
  manati: { hab: "costa", mode: "underwater", pal: { main: "#7b7e83", second: "#a2a5a9" } },
  danta: { hab: "andes", mode: "ground", pal: { main: "#3b2a20", second: "#ffffff" } },
};
export const HAB_NAME = { andes: "los Andes", selva: "la selva", amazonia: "un río de la Amazonía", costa: "el agua del Caribe", desierto: "un desierto", ciudad: "una ciudad", nieve: "la nieve" };
const STYLE_OF = (t) => /acuarela/i.test(t) ? "acuarela" : /lápices|lapices/i.test(t) ? "lapices" : /animado/i.test(t) ? "animado" : /cuentos/i.test(t) ? "cuento" : "realista";
const STYLE_NAME = { realista: "foto realista", acuarela: "acuarela", lapices: "lápices de colores", animado: "dibujo animado", cuento: "libro de cuentos" };

const VAGUE = {
  quien: "Mi animal es un animal.",
  donde: "Vive en un lugar.",
  como: "Es bonito.",
  color: "Es de colores.",
  hace: "Está haciendo algo.",
  estilo: "Como sea.",
  no: "Que no tenga nada raro.",
};

// ---------- Fichas de cada paso para el animal elegido ----------
function chipsFor(animal, r) {
  const others = SIM_IDS.filter((x) => x !== animal);
  const pickOther = (ok) => r.pick(others.filter(ok).length ? others.filter(ok) : others);
  const out = {};
  for (const s of STEPS) {
    const k = s.key;
    let list;
    if (k === "estilo") {
      // El estilo es un gusto, no un dato: cualquier estilo claro sirve.
      const styles = [...new Set(SIM_IDS.map((x) => frase(x, "estilo")))];
      list = r.sample(styles, 3).map((t) => ({ text: t, kind: "style" }));
    } else if (k === "no") {
      list = [{ text: frase(animal, "no"), kind: "ok" }];
    } else {
      const b = k === "donde" ? pickOther((x) => LOOK[x].hab !== LOOK[animal].hab)
        : k === "hace" ? pickOther((x) => LOOK[x].mode !== LOOK[animal].mode)
        : pickOther(() => true);
      list = [{ text: frase(animal, k), kind: "ok" }, { text: frase(b, k), kind: "other", from: b }];
    }
    list.push({ text: VAGUE[k], kind: "vague" });
    out[k] = r.shuffle(list);
  }
  return out;
}

// ---------- Qué entiende la "IA" con las fichas elegidas ----------
// sel[k] = ficha elegida o null. Devuelve lo que se dibuja y lo que la IA tuvo que adivinar.
function interpret(animal, sel, r) {
  const guesses = [];
  const ok = {};
  const others = SIM_IDS.filter((x) => x !== animal);
  // Paso 1: quién
  let who = animal;
  if (!sel.quien || sel.quien.kind !== "ok") {
    who = sel.quien?.kind === "other" ? sel.quien.from : r.pick(others);
    guesses.push(`No supo qué animal era: dibujó ${EJEMPLOS[who].art} ${EJEMPLOS[who].nombre}.`);
  } else ok.quien = true;
  // Paso 2: dónde
  let hab = LOOK[animal].hab;
  if (sel.donde?.kind === "ok") ok.donde = true;
  else if (sel.donde?.kind === "other") { hab = LOOK[sel.donde.from].hab; guesses.push(`Lo puso en ${HAB_NAME[hab]}: ese no es su lugar.`); }
  else { hab = r.pick(["desierto", "ciudad", "nieve"]); guesses.push(`No sabía dónde vive: lo puso en ${HAB_NAME[hab]}.`); }
  // Paso 3: cómo es
  let shape = "ok";
  if (sel.como?.kind === "ok") ok.como = true;
  else if (sel.como?.kind === "other") { shape = "mix:" + sel.como.from; guesses.push(`Le puso partes de ${EJEMPLOS[sel.como.from].art} ${EJEMPLOS[sel.como.from].nombre}.`); }
  else { shape = "cute"; guesses.push("No sabía cómo es: le inventó un moño y brillos."); }
  // Paso 4: color
  let pal = LOOK[who].pal;
  if (sel.color?.kind === "ok") { ok.color = true; pal = LOOK[animal].pal; }
  else if (sel.color?.kind === "other") { pal = LOOK[sel.color.from].pal; guesses.push("Lo pintó con los colores de otro animal."); }
  else if (sel.color?.kind === "vague") { pal = { main: "url(#sim-rainbow)", second: "#ffffff" }; guesses.push("\"De colores\": lo pintó como un arcoíris."); }
  else { pal = r.pick([{ main: "#3f8fd8", second: "#bcdcf7" }, { main: "#6abf3b", second: "#d3efc0" }, { main: "#e2723b", second: "#f7d3bf" }]); guesses.push("No le dijiste el color: eligió uno al azar."); }
  // Paso 5: qué hace
  let mode = LOOK[animal].mode;
  if (sel.hace?.kind === "ok") ok.hace = true;
  else if (sel.hace?.kind === "other") { mode = LOOK[sel.hace.from].mode; guesses.push("Lo puso a hacer algo que tu animal no está haciendo."); }
  else { mode = "float"; guesses.push("No sabía qué hacía: lo dejó flotando, confundido."); }
  // Paso 6: estilo
  let style;
  if (sel.estilo && sel.estilo.kind === "style") { ok.estilo = true; style = STYLE_OF(sel.estilo.text); }
  else { style = r.pick(Object.keys(STYLE_NAME)); guesses.push(`No le dijiste cómo la querías: hizo ${STYLE_NAME[style]}.`); }
  // Paso 7: qué no
  let extras = [];
  if (sel.no?.kind === "ok") ok.no = true;
  else {
    extras = animal === "aguila" ? ["letras", "jaula"] : ["cuernos", "letras", animal === "delfin" || animal === "manati" ? "patas" : "alas"];
    guesses.push(`Sin el paso 7 le agregó cosas raras: ${extras.join(", ")}.`);
  }
  const nOk = Object.keys(ok).length;
  return { who, hab, shape, pal, mode, style, extras, guesses, ok, nOk, perfect: nOk === 7 };
}

// ---------- Dibujo ----------
const NS = "http://www.w3.org/2000/svg";
function s(tag, attrs = {}, ...kids) {
  const e = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) if (v != null) e.setAttribute(k, v);
  kids.flat().forEach((c) => c && e.append(c));
  return e;
}

function background(hab) {
  const g = s("g");
  const sky = (c1, c2) => g.append(s("rect", { x: 0, y: 0, width: 400, height: 300, fill: `url(#sky-${hab})` }), s("defs", {}, s("linearGradient", { id: `sky-${hab}`, x1: 0, y1: 0, x2: 0, y2: 1 }, s("stop", { offset: 0, "stop-color": c1 }), s("stop", { offset: 1, "stop-color": c2 }))));
  if (hab === "andes") {
    sky("#bfe0f2", "#eaf5fb");
    g.append(s("polygon", { points: "0,170 70,90 140,160 210,80 300,165 360,110 400,150 400,300 0,300", fill: "#7f9a83" }),
      s("rect", { x: 0, y: 200, width: 400, height: 100, fill: "#8c9b5a" }));
    for (const x of [40, 95, 320, 365]) g.append(s("rect", { x: x - 3, y: 188, width: 6, height: 30, fill: "#6b5a3a" }), s("circle", { cx: x, cy: 186, r: 11, fill: "#b9c86a" }));
    g.append(s("ellipse", { cx: 120, cy: 150, rx: 120, ry: 18, fill: "#ffffff", opacity: 0.55 }), s("ellipse", { cx: 310, cy: 135, rx: 100, ry: 14, fill: "#ffffff", opacity: 0.5 }));
  } else if (hab === "selva") {
    sky("#9fd6b3", "#d7f0df");
    g.append(s("rect", { x: 0, y: 220, width: 400, height: 80, fill: "#2f6b34" }));
    for (const [x, w] of [[20, 50], [110, 40], [300, 60], [360, 45]]) g.append(s("rect", { x, y: 40, width: 14, height: 190, fill: "#5a3d24" }), s("circle", { cx: x + 7, cy: 50, r: w, fill: "#2e7d3a" }));
    g.append(s("ellipse", { cx: 200, cy: 30, rx: 260, ry: 45, fill: "#256b30" }));
  } else if (hab === "amazonia") {
    sky("#bfe6d0", "#eef8f2");
    g.append(s("ellipse", { cx: 200, cy: 115, rx: 260, ry: 60, fill: "#2f7d3c" }),
      s("rect", { x: 0, y: 160, width: 400, height: 140, fill: "#9b6a3e" }),
      s("path", { d: "M0 175 Q100 165 200 175 T400 175", stroke: "#b88a5d", "stroke-width": 4, fill: "none" }));
  } else if (hab === "costa") {
    sky("#a9dcf5", "#e7f6fd");
    g.append(s("rect", { x: 0, y: 140, width: 400, height: 160, fill: "#2f88c2" }),
      s("polygon", { points: "0,140 120,140 60,165 0,170", fill: "#e8d39c" }),
      s("path", { d: "M0 150 Q50 140 100 150 T200 150 T300 150 T400 150", stroke: "#8ccbea", "stroke-width": 3, fill: "none" }));
  } else if (hab === "desierto") {
    sky("#f7d79a", "#fdf1d6");
    g.append(s("circle", { cx: 340, cy: 55, r: 26, fill: "#f6b93b" }),
      s("path", { d: "M0 210 Q100 170 200 210 T400 200 V300 H0 Z", fill: "#e2b86b" }),
      s("rect", { x: 60, y: 160, width: 12, height: 50, rx: 6, fill: "#4f8a3a" }), s("rect", { x: 48, y: 175, width: 10, height: 20, rx: 5, fill: "#4f8a3a" }));
  } else if (hab === "ciudad") {
    sky("#c9d3dd", "#eef2f6");
    for (const [x, hgt] of [[0, 120], [60, 170], [130, 90], [280, 150], [340, 110]]) {
      g.append(s("rect", { x, y: 230 - hgt, width: 55, height: hgt, fill: "#8a96a3" }));
      for (let yy = 240 - hgt; yy < 220; yy += 22) g.append(s("rect", { x: x + 10, y: yy, width: 10, height: 10, fill: "#f6e7a8" }), s("rect", { x: x + 32, y: yy, width: 10, height: 10, fill: "#f6e7a8" }));
    }
    g.append(s("rect", { x: 0, y: 230, width: 400, height: 70, fill: "#5d6670" }));
  } else {
    sky("#dbe9f3", "#f8fbfd");
    g.append(s("path", { d: "M0 200 Q200 170 400 200 V300 H0 Z", fill: "#ffffff" }));
    for (let i = 0; i < 25; i++) g.append(s("circle", { cx: (i * 53) % 400, cy: (i * 37) % 180, r: 2.5, fill: "#ffffff" }));
  }
  return g;
}

// Figura de cada animal, centrada en (0,0) y mirando a la izquierda. pal = colores.
function animalShape(id, pal) {
  const m = pal.main, sc = pal.second;
  const g = s("g", { class: "sim-animal" });
  const eye = (x, y) => s("circle", { cx: x, cy: y, r: 3.2, fill: "#111" });
  if (id === "oso") {
    g.append(s("ellipse", { cx: 10, cy: 10, rx: 62, ry: 42, fill: m }),
      ...[-30, 0, 30, 52].map((x) => s("rect", { x: x - 8, y: 35, width: 16, height: 30, rx: 6, fill: m })),
      s("circle", { cx: -52, cy: -18, r: 30, fill: m }),
      s("circle", { cx: -70, cy: -44, r: 9, fill: m }), s("circle", { cx: -36, cy: -46, r: 9, fill: m }),
      s("ellipse", { cx: -62, cy: -20, rx: 10, ry: 8, fill: sc }), s("ellipse", { cx: -42, cy: -22, rx: 10, ry: 8, fill: sc }),
      eye(-62, -20), eye(-42, -22), s("ellipse", { cx: -70, cy: -4, rx: 10, ry: 7, fill: sc }), s("circle", { cx: -76, cy: -6, r: 3, fill: "#111" }),
      s("path", { d: "M-20 15 Q-5 30 10 15", fill: sc }));
  } else if (id === "danta") {
    g.append(s("ellipse", { cx: 12, cy: 8, rx: 64, ry: 36, fill: m }),
      ...[-28, 0, 28, 50].map((x) => s("rect", { x: x - 7, y: 30, width: 14, height: 34, rx: 5, fill: m })),
      s("ellipse", { cx: -52, cy: -10, rx: 28, ry: 22, fill: m }),
      s("rect", { x: -92, y: -6, width: 22, height: 12, rx: 6, fill: m }),
      s("path", { d: "M-92 6 Q-80 12 -66 8", stroke: sc, "stroke-width": 3, fill: "none" }),
      s("circle", { cx: -40, cy: -34, r: 8, fill: m, stroke: sc, "stroke-width": 2 }), eye(-56, -16));
  } else if (id === "aguila") {
    g.append(s("path", { d: "M-10 -10 L60 -40 L40 10 Z", fill: m }),
      s("ellipse", { cx: 0, cy: 10, rx: 34, ry: 46, fill: sc }),
      s("rect", { x: -34, y: -12, width: 68, height: 12, fill: pal.band || m }),
      s("circle", { cx: -6, cy: -44, r: 22, fill: m }),
      s("polygon", { points: "-20,-62 -14,-80 -6,-64 2,-82 8,-64 16,-78 16,-58", fill: m }),
      s("path", { d: "M-26 -42 L-40 -36 L-28 -30 Z", fill: "#e2b23b" }), eye(-14, -46),
      s("rect", { x: -16, y: 52, width: 8, height: 12, fill: "#e2b23b" }), s("rect", { x: 6, y: 52, width: 8, height: 12, fill: "#e2b23b" }));
  } else if (id === "delfin") {
    g.append(s("path", { d: "M-80 4 Q-60 -30 10 -24 Q60 -20 80 -2 L104 -22 L96 6 L108 26 L80 12 Q40 32 -20 22 Q-60 18 -80 4 Z", fill: m }),
      s("path", { d: "M-80 4 L-112 0 L-80 -6 Z", fill: m }),
      s("path", { d: "M10 -24 Q22 -34 34 -22 Z", fill: m }),
      s("path", { d: "M-40 16 Q0 26 40 14", stroke: sc, "stroke-width": 6, fill: "none" }), eye(-56, -6));
  } else {
    // manatí
    g.append(s("ellipse", { cx: 0, cy: 0, rx: 78, ry: 36, fill: m }),
      s("ellipse", { cx: 84, cy: 2, rx: 24, ry: 26, fill: m }),
      s("ellipse", { cx: -64, cy: 0, rx: 24, ry: 22, fill: m }),
      s("ellipse", { cx: -78, cy: 6, rx: 12, ry: 10, fill: sc }),
      s("ellipse", { cx: -30, cy: 30, rx: 14, ry: 7, fill: m, transform: "rotate(30 -30 30)" }), eye(-66, -6));
  }
  return g;
}

// Partes que la IA "mezcla" cuando el paso 3 describe a otro animal.
function mixPart(from) {
  if (from === "danta") return s("rect", { x: -100, y: -8, width: 24, height: 12, rx: 6, fill: "#3b2a20" });
  if (from === "aguila") return s("path", { d: "M-10 -20 L-60 -80 L20 -30 Z", fill: "#8f9399" });
  if (from === "delfin") return s("path", { d: "M-10 -36 Q4 -66 20 -36 Z", fill: "#f0a3b6" });
  if (from === "manati") return s("ellipse", { cx: 90, cy: 0, rx: 22, ry: 24, fill: "#7b7e83" });
  return s("circle", { cx: -50, cy: -48, r: 12, fill: "#1f1f1f" });
}

export function scene(look) {
  const svg = s("svg", { viewBox: "0 0 400 300", class: `sim-svg style-${look.style}`, role: "img" });
  svg.append(s("defs", {},
    s("linearGradient", { id: "sim-rainbow", x1: 0, y1: 0, x2: 1, y2: 0 },
      ...["#e74c3c", "#f39c12", "#f1c40f", "#2ecc71", "#3498db", "#9b59b6"].map((c, i) => s("stop", { offset: i / 5, "stop-color": c }))),
    s("filter", { id: "f-acuarela" }, s("feTurbulence", { type: "fractalNoise", baseFrequency: 0.04, numOctaves: 2, result: "n" }), s("feDisplacementMap", { in: "SourceGraphic", in2: "n", scale: 7 }), s("feGaussianBlur", { stdDeviation: 0.8 })),
    s("filter", { id: "f-lapices" }, s("feTurbulence", { type: "turbulence", baseFrequency: 0.9, numOctaves: 1, result: "n" }), s("feDisplacementMap", { in: "SourceGraphic", in2: "n", scale: 3 })),
    s("filter", { id: "f-cuento" }, s("feColorMatrix", { type: "matrix", values: "0.9 0.25 0.1 0 0.04  0.2 0.8 0.1 0 0.02  0.1 0.2 0.6 0 0  0 0 0 1 0" }))));
  const art = s("g", { filter: { acuarela: "url(#f-acuarela)", lapices: "url(#f-lapices)", cuento: "url(#f-cuento)" }[look.style] || null });
  art.append(background(look.hab));
  // Posición según lo que está haciendo
  const pos = { ground: [210, 200, 1], branch: [230, 120, 0.9], water: [200, 175, 1], underwater: [200, 190, 0.95], float: [200, 120, 0.85] }[look.mode];
  if (look.mode === "branch") art.append(s("rect", { x: 120, y: 182, width: 260, height: 14, rx: 7, fill: "#6b4a2b" }));
  if (look.mode === "underwater") art.append(s("rect", { x: 0, y: 0, width: 400, height: 300, fill: "#2f88c2", opacity: 0.35 }),
    ...[60, 110, 300, 350].map((x) => s("path", { d: `M${x} 300 Q${x - 12} 260 ${x} 230 Q${x + 12} 200 ${x} 170`, stroke: "#3f9b4a", "stroke-width": 6, fill: "none" })));
  const a = s("g", { transform: `translate(${pos[0]} ${pos[1]}) scale(${pos[2]})` });
  a.append(animalShape(look.who, look.pal));
  if (look.shape.startsWith("mix:")) a.append(mixPart(look.shape.slice(4)));
  if (look.shape === "cute") a.append(s("text", { x: -40, y: -60, "font-size": 34 }, "🎀"), s("text", { x: 30, y: -50, "font-size": 24 }, "✨"));
  if (look.extras.includes("cuernos")) a.append(s("path", { d: "M-60 -40 L-70 -78 L-50 -46 Z M-40 -42 L-36 -80 L-28 -44 Z", fill: "#e9e1cf", stroke: "#8a7f68", "stroke-width": 2 }));
  if (look.extras.includes("alas")) a.append(s("path", { d: "M0 -10 Q30 -80 80 -60 Q50 -40 30 -6 Z", fill: "#ffffff", stroke: "#bbb", "stroke-width": 2, opacity: 0.95 }));
  if (look.extras.includes("patas")) a.append(...[-30, 10, 40].map((x) => s("rect", { x: x - 6, y: 24, width: 12, height: 30, rx: 5, fill: "#b07a52" })));
  art.append(a);
  if (look.mode === "water") art.append(s("path", { d: "M0 200 Q50 188 100 200 T200 200 T300 200 T400 200 V300 H0 Z", fill: "#9b6a3e", opacity: 0.85 }));
  if (look.mode === "float") art.append(s("text", { x: 250, y: 70, "font-size": 40 }, "❓"));
  if (look.extras.includes("jaula")) for (let x = 150; x <= 310; x += 20) art.append(s("rect", { x, y: 40, width: 4, height: 200, fill: "#555" }));
  if (look.extras.includes("letras")) art.append(s("text", { x: 200, y: 280, "text-anchor": "middle", "font-size": 40, "font-weight": 800, fill: "#d6336c", opacity: 0.85, "font-family": "Montserrat, sans-serif" }, "ANIMAL"));
  svg.append(art);
  if (look.style === "animado") svg.querySelectorAll(".sim-animal > *").forEach((e) => { e.setAttribute("stroke", "#1b1b1b"); e.setAttribute("stroke-width", "3"); });
  return svg;
}

// ---------- Pantalla ----------
export function viewSim(m, end) {
  const ms = mState(m.id);
  ms.perfect ??= [];
  const wrap = h("section", { class: "sim" });
  const b = buddy("Elige un animal y arma su prompt tocando una ficha en cada paso. Mira lo que dibuja la IA.", "hi");
  let animal = SIM_IDS.find((x) => !ms.perfect.includes(x)) || SIM_IDS[0];
  let r = rng();
  let chips = chipsFor(animal, r);
  const sel = {};

  const progress = h("div", { class: "sim-progress" });
  const paintProgress = () => put(progress,
    h("span", {}, `Imágenes perfectas: ${ms.perfect.length} de ${GOAL}`),
    h("span", { class: "dots", "aria-hidden": "true" }, Array.from({ length: GOAL }, (_, i) => h("span", { class: `dot ${i < ms.perfect.length ? "ok" : ""}` }))),
    ms.perfect.length ? h("span", { class: "muted small" }, "Logradas: " + ms.perfect.map((x) => EJEMPLOS[x].emoji + " " + EJEMPLOS[x].nombre).join(", ")) : null,
    ms.done ? h("span", { class: "row", style: { margin: 0 } }, end.nextLink()) : null);

  const picker = h("div", { class: "sim-animals", role: "radiogroup", "aria-label": "Elige tu animal" });
  const paintPicker = () => put(picker, SIM_IDS.map((id) => h("button", {
    type: "button", role: "radio", "aria-checked": String(id === animal), class: `sim-animal-btn ${id === animal ? "on" : ""} ${ms.perfect.includes(id) ? "done" : ""}`,
    onclick: () => { animal = id; r = rng(); chips = chipsFor(animal, r); for (const k in sel) delete sel[k]; paintPicker(); paintSteps(); update(); },
  }, h("span", { "aria-hidden": "true" }, EJEMPLOS[id].emoji), " ", EJEMPLOS[id].nombre, ms.perfect.includes(id) ? " ✅" : "")));

  const steps = h("div", { class: "sim-steps" });
  const paintSteps = () => put(steps, STEPS.map((st) => h("fieldset", { class: `sim-step ${sel[st.key] ? "has" : ""}` },
    h("legend", {}, `${st.icon} Paso ${st.n} · ${st.q}`),
    h("div", { class: "sim-chips" }, chips[st.key].map((c) => h("button", {
      type: "button", class: `sim-chip ${sel[st.key] === c ? "on" : ""}`, "aria-pressed": String(sel[st.key] === c),
      onclick: () => { sel[st.key] = sel[st.key] === c ? null : c; paintSteps(); update(); steps.querySelector(`[data-k="${st.key}"]`)?.focus(); },
      "data-k": st.key,
    }, c.text))))));

  const stage = h("div", { class: "sim-stage" });
  const promptBox = h("div", { class: "prompt-box sel sim-prompt" });
  const guessList = h("ul", { class: "sim-guesses" });
  const meter = h("div", { class: "sim-meter" });
  let lastPerfect = false;

  const update = () => {
    const look = interpret(animal, sel, rng(Object.values(sel).map((c) => (c ? c.text.length : 0)).reduce((a, x) => a * 31 + x, 7)));
    const svg = scene(look);
    svg.setAttribute("aria-label", `Imagen simulada: ${EJEMPLOS[look.who].nombre} en ${HAB_NAME[look.hab]}, estilo ${STYLE_NAME[look.style]}. ${look.guesses.join(" ")}`);
    put(stage, svg);
    const text = STEPS.map((st) => sel[st.key]?.text).filter(Boolean).join(" ");
    put(promptBox, h("b", {}, "Tu prompt: "), text || h("span", { class: "muted" }, "(todavía vacío: toca una ficha en cada paso)"));
    put(meter, h("span", {}, `Pasos claros: ${look.nOk} de 7`), h("span", { class: "sim-bar", role: "img", "aria-label": `${look.nOk} de 7` }, h("i", { style: { width: (look.nOk / 7) * 100 + "%" } })));
    put(guessList, look.guesses.length ? look.guesses.map((g) => h("li", {}, "🤖 " + g)) : h("li", { class: "ok" }, "✅ La IA no tuvo que adivinar nada."));
    if (look.perfect && !lastPerfect) {
      const nuevo = !ms.perfect.includes(animal);
      if (nuevo) ms.perfect.push(animal);
      const res = customProgress(m, nuevo && !S.teacherView ? PTS_PERFECT : 0, ms.perfect.length >= GOAL, { animal, perfecto: true, prompt: text.slice(0, 600) });
      b.say(res.finished ? `¡Imagen perfecta! Completaste la misión con ${GOAL} animales. 🏆` : nuevo ? `¡Imagen perfecta! +${PTS_PERFECT} puntos. Ahora prueba con otro animal.` : "¡Imagen perfecta otra vez! Prueba con un animal nuevo.", "cheer", true);
      if (res.finished || nuevo) end.celebrate();
      paintProgress(); paintPicker();
    } else if (!look.perfect) {
      const n = Object.values(sel).filter(Boolean).length;
      b.say(n === 0 ? "Elige un animal y arma su prompt tocando una ficha en cada paso. Mira lo que dibuja la IA."
        : look.nOk >= 5 ? "¡Casi! Mira la lista: ¿qué tuvo que adivinar la IA?"
        : "Mira lo que inventó la IA. ¿Qué ficha le ayuda a entender mejor?", look.nOk >= 5 ? "think" : "hi");
    }
    lastPerfect = look.perfect;
  };

  paintProgress(); paintPicker(); paintSteps(); update();
  put(wrap,
    h("h2", { class: "section-title" }, "🎨 Arma el prompt y mira la imagen"),
    progress,
    h("p", { class: "label" }, "1. Elige tu animal"), picker,
    h("div", { class: "sim-grid" },
      h("div", { class: "sim-left" }, h("p", { class: "label" }, "2. Toca una ficha en cada paso"), steps),
      h("div", { class: "sim-right" },
        h("p", { class: "label" }, "3. Esto dibuja la IA de Honti"), stage, meter, promptBox,
        listenButton(() => STEPS.map((st) => sel[st.key]?.text).filter(Boolean).join(" ") || "Tu prompt está vacío."),
        h("p", { class: "label" }, "Lo que la IA tuvo que adivinar"), guessList, b.el)),
    h("p", { class: "muted small" }, "Esta es una IA de mentiras, hecha para practicar: así se equivoca una IA real cuando le faltan datos."));
  return wrap;
}
