// Misión "Entrena a la IA": un minijuego al estilo de "IA para océanos" de Code.org, con los animales del curso.
// 1) Enseñar: el estudiante etiqueta "fotos" (dibujos) como "sí es / no es" su animal.
// 2) Probar: la IA clasifica fotos nuevas SOLA, comparándolas con lo que aprendió (vecinos más cercanos, k = 3).
//    Con pocos ejemplos se equivoca; si casi todos los ejemplos estaban en el mismo fondo, puede fijarse en el fondo (sesgo).
// 3) Dejarla aprendiendo sola: así entrenaron a las IA de hoy, con millones de fotos y su descripción.
import { h, put, rng } from "./util.js";
import { buddy } from "./honti.js";
import { listenButton } from "./a11y.js";
import { EJEMPLOS } from "./ejemplos.js";
import { SIM_IDS, LOOK, HAB_NAME, scene } from "./sim.js";
import { S, mState, customProgress } from "./state.js";

const MIN_TRAIN = 8;
const PTS = 30;
const HABS = ["andes", "selva", "amazonia", "costa", "desierto", "ciudad", "nieve"];
// "Forma" de cada animal para la IA: los parecidos quedan cerca (oso y danta; delfín y manatí).
const SHAPE = { oso: [1, 0.25, 0], danta: [0.85, 0.35, 0.05], aguila: [0, 1, 0], delfin: [0, 0.1, 1], manati: [0.25, 0, 0.9] };
const SIMILAR = { oso: "danta", danta: "oso", delfin: "manati", manati: "delfin", aguila: "oso" };
const nombre = (id) => `${EJEMPLOS[id].art} ${EJEMPLOS[id].nombre}`;

// ---------- Fotos ----------
function shade(hex, f) {
  if (!hex.startsWith("#")) return hex;
  const n = parseInt(hex.slice(1), 16);
  const c = [n >> 16, (n >> 8) & 255, n & 255].map((v) => Math.max(0, Math.min(255, Math.round(v * f))));
  return "#" + c.map((v) => v.toString(16).padStart(2, "0")).join("");
}
function rgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

function makePhoto(sp, hab, r) {
  const f = 0.85 + r.next() * 0.3;
  const pal = { ...LOOK[sp].pal, main: shade(LOOK[sp].pal.main, f), second: shade(LOOK[sp].pal.second, 1) };
  return { sp, hab, pal, size: 0.9 + r.next() * 0.2 };
}
function randomPhoto(target, r) {
  const sp = r.next() < 0.45 ? target : r.pick(SIM_IDS.filter((x) => x !== target));
  const hab = r.next() < 0.75 ? LOOK[sp].hab : r.pick(HABS.filter((x) => x !== LOOK[sp].hab));
  return makePhoto(sp, hab, r);
}
// Fotos de prueba: algunas fáciles y algunas "trampa" (el animal en otro lugar, o un animal parecido en su lugar).
function testSet(target, r) {
  const own = LOOK[target].hab;
  const odd = HABS.filter((x) => x !== own);
  const others = SIM_IDS.filter((x) => x !== target);
  const list = [
    makePhoto(target, own, r), makePhoto(target, own, r), makePhoto(target, own, r), makePhoto(target, own, r),
    makePhoto(target, r.pick(odd), r), makePhoto(target, r.pick(odd), r),
    makePhoto(SIMILAR[target], own, r), makePhoto(r.pick(others), own, r),
    ...r.sample(others, 4).map((sp) => makePhoto(sp, LOOK[sp].hab, r)),
  ];
  return r.shuffle(list);
}
function photoSvg(p) {
  const svg = scene({ who: p.sp, hab: p.hab, shape: "ok", pal: p.pal, mode: LOOK[p.sp].mode, style: "realista", extras: [] });
  svg.setAttribute("aria-label", `Foto de ${EJEMPLOS[p.sp].nombre} en ${HAB_NAME[p.hab]}`);
  return svg;
}

// ---------- La IA: vecinos más cercanos ----------
function features(p) {
  return [...SHAPE[p.sp].map((v) => v * 1.0), ...rgb(p.pal.main.startsWith("#") ? p.pal.main : "#888888").map((v) => v * 0.5),
    ...HABS.map((x) => (x === p.hab ? 0.95 : 0)), p.size * 0.2];
}
function classify(memory, p) {
  if (!memory.length) return { yes: false, conf: 0.5 };
  const f = features(p);
  const near = memory.map((m) => ({ m, d: Math.hypot(...m.f.map((v, i) => v - f[i])) })).sort((a, b) => a.d - b.d).slice(0, 3);
  const votes = near.filter((x) => x.m.yes).length;
  return { yes: votes * 2 > near.length, conf: Math.max(votes, near.length - votes) / near.length };
}

// ---------- Pantalla ----------
export function viewEntrena(m, end) {
  const ms = mState(m.id);
  const r = rng();
  const wrap = h("section", { class: "entrena" });
  const b = buddy("Las primeras IA no entendían prompts: aprendían mirando fotos con su nombre. ¡Hoy tú vas a entrenar una!", "hi");
  let target = "oso";
  let memory = [];
  let current = null;
  const body = h("div", {});
  const status = h("div", { class: "entrena-status" });
  const paintStatus = () => put(status,
    h("span", {}, `🧠 Fotos que le enseñaste: ${memory.length}`),
    h("span", { class: "entrena-strip", "aria-hidden": "true" }, memory.slice(-12).map((x) => h("span", { class: `entrena-chip ${x.yes ? "yes" : "no"}` }, x.yes ? "✓" : "✗"))));

  // Paso 0: elegir el animal que la IA va a aprender a reconocer
  const choose = () => {
    memory = [];
    b.say("Elige el animal que tu IA va a aprender a reconocer.", "hi");
    put(body, h("div", { class: "card" },
      h("p", { class: "label" }, "🐾 ¿Qué animal va a aprender a reconocer tu IA?"),
      h("div", { class: "sim-animals" }, SIM_IDS.map((id) => h("button", { type: "button", class: "sim-animal-btn", onclick: () => { target = id; train(); } },
        h("span", { "aria-hidden": "true" }, EJEMPLOS[id].emoji), " ", EJEMPLOS[id].nombre)))));
    paintStatus();
  };

  // Paso 1: enseñar
  const train = () => {
    current = randomPhoto(target, r);
    if (!memory.length) b.say(`Mira cada foto y dile a la IA si es o no es ${nombre(target)}. Ella guarda todo lo que le enseñas.`, "hi");
    const answer = (yes) => {
      const right = (current.sp === target) === yes;
      memory.push({ f: features(current), yes, p: current });
      if (!right) b.say(`Ojo: le enseñaste algo que no es cierto. La IA aprende lo que tú le dices, ¡aunque esté mal!`, "hug");
      else if (memory.length === MIN_TRAIN) b.say("¡Ya puedes probar tu IA! O sigue enseñándole: más fotos, mejor aprende.", "cheer", true);
      else b.say(`La IA guardó esa foto con su respuesta. Lleva ${memory.length}.`, "think");
      train();
    };
    const testBtn = h("button", { type: "button", class: "btn lime big", disabled: memory.length < MIN_TRAIN, onclick: test }, "🤖 Que la IA lo intente sola");
    put(body, h("div", { class: "card entrena-card" },
      h("p", { class: "label" }, `📸 Foto ${memory.length + 1}: ¿es ${nombre(target)}?`),
      h("div", { class: "entrena-photo" }, photoSvg(current)),
      h("div", { class: "row center" },
        h("button", { type: "button", class: "btn primary big", onclick: () => answer(true) }, `✅ Sí es ${nombre(target)}`),
        h("button", { type: "button", class: "btn big", onclick: () => answer(false) }, "❌ No es")),
      h("div", { class: "row center" }, testBtn,
        memory.length < MIN_TRAIN ? h("span", { class: "muted small" }, `Enséñale al menos ${MIN_TRAIN} fotos (faltan ${MIN_TRAIN - memory.length}).`) : null)));
    paintStatus();
  };

  // Paso 2: la IA prueba sola con fotos nuevas
  const test = () => {
    const set = testSet(target, r);
    const own = LOOK[target].hab;
    const res = set.map((p) => ({ p, ...classify(memory, p), truth: p.sp === target }));
    const hits = res.filter((x) => x.yes === x.truth).length;
    const bgErrors = res.filter((x) => x.yes !== x.truth && ((x.truth && x.p.hab !== own) || (!x.truth && x.p.hab === own))).length;
    const simErrors = res.filter((x) => x.yes !== x.truth && x.p.sp === SIMILAR[target]).length;
    ms.probo = true;
    customProgress(m, 0, false, { fase: "probar", animal: target, entrenadas: memory.length, aciertos: hits, de: set.length });
    let msg;
    if (hits === set.length) msg = `¡Perfecto! Acertó ${hits} de ${set.length}. Tu IA aprendió muy bien.`;
    else if (bgErrors >= 2) msg = `Acertó ${hits} de ${set.length}. Mira los errores: ¡la IA se fijó en el FONDO, no en el animal! Como casi todas tus fotos de ${nombre(target)} estaban en ${HAB_NAME[own]}, cree que ese lugar es la pista. Enséñale fotos en otros lugares.`;
    else if (simErrors) msg = `Acertó ${hits} de ${set.length}. Se confundió con ${nombre(SIMILAR[target])}, que se parece. Necesita más ejemplos de los dos.`;
    else msg = `Acertó ${hits} de ${set.length}. Con más fotos aprende mejor. ¿Le enseñas más?`;
    b.say(msg, hits === set.length ? "cheer" : "think", hits === set.length);
    put(body, h("div", { class: "card" },
      h("p", { class: "label" }, `🤖 La IA miró ${set.length} fotos nuevas y decidió sola`),
      h("div", { class: "entrena-grid" }, res.map((x) => h("figure", { class: `entrena-test ${x.yes === x.truth ? "ok" : "bad"}` },
        photoSvg(x.p),
        h("figcaption", {}, h("b", {}, x.yes ? "La IA dijo: Sí es" : "La IA dijo: No es"), h("span", {}, x.yes === x.truth ? "✔ Acertó" : `✘ Se equivocó: era ${EJEMPLOS[x.p.sp].nombre}`))))),
      h("p", { class: "entrena-score" }, `Acertó ${hits} de ${set.length}`),
      h("div", { class: "row center" },
        h("button", { type: "button", class: "btn", onclick: train }, "📸 Enseñarle más fotos"),
        h("button", { type: "button", class: "btn", onclick: choose }, "🔄 Empezar con otro animal"),
        h("button", { type: "button", class: "btn lime", onclick: alone }, "🚀 Dejarla aprendiendo sola"))));
    paintStatus();
  };

  // Paso 3: aprender sola con millones de fotos (así se entrenaron las IA de hoy)
  const alone = () => {
    const steps = [[50, 70], [500, 81], [5000, 89], [50000, 94], [500000, 97], [1000000, 99]];
    const count = h("div", { class: "entrena-count" }, "0");
    const bar = h("i", { style: { width: "0%" } });
    const pct = h("span", {}, "0 %");
    b.say("Ahora la IA mira fotos que ya tienen su nombre escrito, sin parar. Nadie tiene que decirle sí o no.", "think");
    put(body, h("div", { class: "card center" },
      h("p", { class: "label" }, "🚀 La IA está aprendiendo sola: mira fotos que ya traen su descripción"),
      count, h("p", { class: "muted" }, "fotos vistas"),
      h("div", { class: "entrena-acc" }, h("span", {}, "Aciertos:"), h("span", { class: "sim-bar" }, bar), pct)));
    const calm = document.documentElement.classList.contains("a11y-calm") || matchMedia("(prefers-reduced-motion: reduce)").matches;
    let i = 0;
    const tick = () => {
      const [n, a] = steps[i];
      count.textContent = n.toLocaleString("es-CO");
      bar.style.width = a + "%";
      pct.textContent = a + " %";
      i += 1;
      if (i < steps.length) setTimeout(tick, calm ? 0 : 700);
      else setTimeout(finish, calm ? 0 : 900);
    };
    tick();
  };

  const finish = () => {
    const first = !ms.done;
    ms.sola = true;
    const res = customProgress(m, first && !S.teacherView ? PTS : 0, true, { fase: "sola", animal: target });
    if (res.finished) end.celebrate();
    const text = "Así fue como aprendieron las IA. Sus antepasados aprendían como tú le enseñaste: mirando muchísimas fotos con su nombre, una por una. "
      + "Después vieron millones de fotos con su descripción y aprendieron a relacionar palabras con imágenes. "
      + "Por eso hoy una IA como Gemini entiende tu prompt y puede crear una imagen nueva. Pero sigue aprendiendo de ejemplos: si los ejemplos tenían errores, ella también se equivoca.";
    b.say("¡Tu IA aprendió! Y así aprendieron también las IA que usamos hoy. 🐾", "cheer", true);
    put(body, h("div", { class: "card" },
      h("h3", {}, "🧬 Así aprendieron las IA"),
      h("ol", { class: "entrena-story" },
        h("li", {}, h("b", {}, "Antes: "), "las IA aprendían como tu juego: personas les mostraban fotos y les decían \"esto es un oso\", \"esto no\"."),
        h("li", {}, h("b", {}, "Después: "), "vieron millones de fotos con su descripción y aprendieron a unir palabras con imágenes."),
        h("li", {}, h("b", {}, "Hoy: "), "por eso Gemini entiende tu prompt y puede crear una imagen nueva de tu animal."),
        h("li", {}, h("b", {}, "Ojo: "), "la IA aprende de sus ejemplos. Si los ejemplos tienen errores o se parecen mucho entre sí, la IA también se equivoca. Por eso tú revisas.")),
      listenButton(() => text),
      h("div", { class: "row" },
        h("button", { type: "button", class: "btn", onclick: choose }, "🔄 Entrenar otra IA"),
        end.nextLink())));
  };

  choose();
  put(wrap, h("h2", { class: "section-title" }, "🧠 Entrena a la IA de Honti"), status, b.el, body);
  return wrap;
}
