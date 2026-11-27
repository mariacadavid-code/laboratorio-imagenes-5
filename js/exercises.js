// Pinta un ejercicio y lo revisa. Todo se puede hacer con teclado: botones, listas y flechas.
// Honti nunca dice "incorrecto": cuenta cuántas partes van bien y anima a mirar otra vez.
import { h, put, rng } from "./util.js";
import { listenButton } from "./a11y.js";

const ICON = { choice: "👆", order: "🔢", match: "🔗", fill: "📝", fix: "🛠️" };
const LABEL = { choice: "Elige", order: "Ordena", match: "Empareja", fill: "Completa", fix: "Arregla el prompt" };
export const typeInfo = (t) => ({ icon: ICON[t] || "⭐", label: LABEL[t] || "Ejercicio" });

const GENERIC_HINTS = {
  choice: ["Lee cada opción despacio, en voz baja.", "Descarta primero la opción que seguro no va."],
  order: ["Busca primero cuál va de primera.", "Luego busca la última y sigue con las del medio."],
  match: ["Empieza por la pareja más fácil.", "Lee la primera palabra de cada frase."],
  fill: ["Prueba cada opción leyendo la frase completa.", "Elige la que tenga más sentido."],
  fix: ["Cambia lo vago por datos claros.", "Revisa que cada frase sea del mismo animal."],
};

const textOf = (ex) => {
  const parts = [ex.q];
  if (ex.box) parts.push(ex.box);
  if (ex.bad) parts.push("Prompt para arreglar: " + ex.bad);
  if (ex.type === "choice") parts.push(...ex.options.map((o, i) => `Opción ${i + 1}: ${o}`));
  if (ex.type === "order") parts.push(...ex.items);
  if (ex.type === "match") parts.push(...ex.pairs.map((p) => p[0]));
  if (ex.type === "fill" || ex.type === "fix") parts.push(ex.parts.map((p) => (typeof p === "string" ? p : " ___ ")).join(""));
  return parts.join(". ");
};

// opts: { buddy, onSolved({ firstTry, usedHint }), onFail(fails), seed }
export function renderExercise(ex, opts = {}) {
  const r = rng(opts.seed);
  const hints = (ex.hints && ex.hints.length ? ex.hints : GENERIC_HINTS[ex.type]) || [];
  let hintsShown = 0;
  let fails = 0;
  let solved = false;
  const fb = h("div", { class: "feedback-slot", "aria-live": "polite" });
  const hintBox = h("div", { class: "hint-list" });
  let getAnswer = () => null;
  let check = () => ({ ok: false });
  let lock = () => {};

  const body = h("div", { class: "ex-body" });

  if (ex.type === "choice") {
    let sel = -1;
    const btns = ex.options.map((o, i) => h("button", {
      type: "button", class: "opt", role: "radio", "aria-checked": "false",
      onclick: () => { sel = i; btns.forEach((b, j) => { b.setAttribute("aria-checked", String(j === i)); b.classList.toggle("on", j === i); }); },
    }, h("span", { class: "opt-dot", "aria-hidden": "true" }), h("span", {}, o)));
    put(body, h("div", { class: "opts", role: "radiogroup", "aria-label": "Opciones" }, btns));
    getAnswer = () => sel;
    check = () => (sel < 0 ? { empty: true } : { ok: sel === ex.answer, msg: sel === ex.answer ? "" : "Esa opción no es. Lee otra vez con calma." });
    lock = () => btns.forEach((b) => (b.disabled = true));
  }

  if (ex.type === "order") {
    let cur = r.shuffle(ex.items.map((t, i) => ({ t, i })));
    if (cur.every((x, k) => x.i === k) && cur.length > 1) cur = [...cur.slice(1), cur[0]];
    const list = h("ol", { class: "order-list" });
    const move = (k, d, focusDir) => {
      const j = k + d;
      if (j < 0 || j >= cur.length) return;
      [cur[k], cur[j]] = [cur[j], cur[k]];
      paint();
      list.children[j]?.querySelector(focusDir > 0 ? ".dn" : ".up")?.focus() || list.children[j]?.querySelector("button")?.focus();
    };
    const paint = () => put(list, cur.map((x, k) => h("li", { class: "order-item" },
      h("span", { class: "order-n", "aria-hidden": "true" }, k + 1),
      h("span", { class: "order-t" }, x.t),
      h("span", { class: "order-btns" },
        h("button", { type: "button", class: "mini up", "aria-label": `Subir: ${x.t}`, disabled: k === 0, onclick: () => move(k, -1, -1) }, "▲"),
        h("button", { type: "button", class: "mini dn", "aria-label": `Bajar: ${x.t}`, disabled: k === cur.length - 1, onclick: () => move(k, 1, 1) }, "▼")))));
    paint();
    put(body, h("p", { class: "muted small" }, "Usa ▲ y ▼ para mover cada tarjeta."), list);
    getAnswer = () => cur.map((x) => x.i);
    check = () => {
      const good = cur.filter((x, k) => x.i === k).length;
      return { ok: good === cur.length, msg: `Tienes ${good} de ${cur.length} en su lugar. Mueve las otras.` };
    };
    lock = () => list.querySelectorAll("button").forEach((b) => (b.disabled = true));
  }

  if (ex.type === "match") {
    const rights = r.shuffle(ex.right || [...new Set(ex.pairs.map((p) => p[1]))]);
    const sels = ex.pairs.map(([left], i) => {
      const id = `m${Math.floor(r.next() * 1e9)}-${i}`;
      const s = h("select", { class: "select", id }, h("option", { value: "" }, "Elige…"), rights.map((x) => h("option", { value: x }, x)));
      return { s, row: h("div", { class: "match-row" }, h("label", { for: id, class: "match-left" }, left), s) };
    });
    put(body, h("div", { class: "match" }, sels.map((x) => x.row)));
    getAnswer = () => sels.map((x) => x.s.value);
    check = () => {
      if (sels.some((x) => !x.s.value)) return { empty: true };
      let good = 0;
      sels.forEach((x, i) => { const ok = x.s.value === ex.pairs[i][1]; if (ok) good++; x.row.classList.toggle("ok", ok); x.row.classList.toggle("bad", !ok); });
      return { ok: good === sels.length, msg: `Tienes ${good} de ${sels.length} parejas bien. Revisa las marcadas.` };
    };
    lock = () => sels.forEach((x) => (x.s.disabled = true));
  }

  if (ex.type === "fill" || ex.type === "fix") {
    const sels = [];
    const stacked = ex.parts.some((p) => p && p.label);
    const line = stacked ? h("div", { class: "fix-rows" }, ex.parts.filter((p) => typeof p !== "string").map((p, i) => {
      const id = `fx${Math.floor(r.next() * 1e9)}-${i}`;
      const s = h("select", { class: "select", id }, h("option", { value: "" }, "Elige la mejor frase…"), p.opts.map((o) => h("option", { value: o }, o)));
      sels.push({ s, a: p.a });
      return h("div", { class: "fix-row" }, h("label", { for: id, class: "fix-label" }, p.label), s);
    })) : h("p", { class: "fill-line" }, ex.parts.map((p) => {
      if (typeof p === "string") return p;
      const s = h("select", { class: "select inline", "aria-label": `Espacio ${sels.length + 1}` }, h("option", { value: "" }, "Elige…"), p.opts.map((o) => h("option", { value: o }, o)));
      sels.push({ s, a: p.a });
      return s;
    }));
    put(body, ex.bad && h("div", { class: "bad-prompt" }, h("b", {}, "😕 Prompt para arreglar: "), ex.bad), line);
    getAnswer = () => sels.map((x) => x.s.value);
    check = () => {
      if (sels.some((x) => !x.s.value)) return { empty: true };
      let good = 0;
      sels.forEach((x) => { const ok = x.s.value === x.a; if (ok) good++; x.s.classList.toggle("ok", ok); x.s.classList.toggle("bad", !ok); });
      return { ok: good === sels.length, msg: sels.length > 1 ? `Tienes ${good} de ${sels.length} espacios bien. Cambia los marcados.` : "Esa palabra no encaja. Lee la frase completa con otra opción." };
    };
    lock = () => sels.forEach((x) => (x.s.disabled = true));
  }

  const hintBtn = h("button", { type: "button", class: "btn ghost", onclick: () => {
    if (hintsShown >= hints.length) return;
    hintBox.append(h("p", { class: "hint-step" }, `💡 Pista ${hintsShown + 1}: ${hints[hintsShown]}`));
    hintsShown++;
    if (hintsShown >= hints.length) hintBtn.disabled = true;
    opts.buddy?.say("Buena idea pedir una pista. Pensar con ayuda también es aprender.", "think");
  } }, "💡 Pista");
  if (!hints.length) hintBtn.disabled = true;

  const checkBtn = h("button", { type: "button", class: "btn primary", onclick: () => {
    if (solved) return;
    const res = check();
    if (res.empty) {
      put(fb, h("div", { class: "feedback hint" }, "Te falta elegir algo. Revisa que no quede ningún \"Elige…\"."));
      return;
    }
    if (res.ok) {
      solved = true;
      lock();
      checkBtn.disabled = true;
      hintBtn.disabled = true;
      const firstTry = fails === 0;
      put(fb, h("div", { class: "feedback ok" }, h("strong", {}, "🎉 ¡Bien hecho!")));
      opts.onSolved?.({ firstTry, usedHint: hintsShown > 0, answer: getAnswer() });
    } else {
      fails++;
      put(fb, h("div", { class: "feedback bad" }, `💛 ${res.msg || "Casi. Mira otra vez."}`, fails >= 2 && hintsShown < hints.length ? " Si quieres, pide una pista." : ""));
      opts.buddy?.say(fails >= 2 ? "Sin afán. Equivocarse es parte de aprender. ¿Probamos con una pista?" : "Casi. Mira otra vez, con calma.", "hug");
      opts.onFail?.(fails);
    }
  } }, "✅ Comprobar");

  const { icon, label } = typeInfo(ex.type);
  const listen = listenButton(() => textOf(ex));
  const el = h("section", { class: "card exercise", "aria-label": "Ejercicio" },
    h("div", { class: "ex-head" }, h("span", { class: "tagpill" }, `${icon} ${label}`), ex.origen === "ia" ? h("span", { class: "tagpill lime" }, "🤖 Hecho a tu medida") : null, listen),
    h("h2", { class: "ex-q" }, ex.q),
    ex.box && h("div", { class: "prompt-box sel" }, ex.box),
    body,
    h("div", { class: "row" }, checkBtn, hintBtn),
    hintBox,
    fb);
  return { el, isSolved: () => solved };
}
