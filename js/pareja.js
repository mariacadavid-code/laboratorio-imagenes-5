// Misión "IA humana" (en parejas, con papel y lápiz).
// Una persona escribe (lee el prompt) y la otra es la "IA": dibuja SOLO lo que escucha, en 1 minuto, sin preguntar.
// Ronda corta ("Haz un oso.") y ronda completa (los 7 pasos) con el mismo animal; luego cambian de papel.
import { h, put, rng } from "./util.js";
import { buddy } from "./honti.js";
import { listenButton, speak, canSpeak } from "./a11y.js";
import { STEPS, EJEMPLOS, promptCompleto, parts } from "./ejemplos.js";
import { S, mState, customProgress } from "./state.js";

const IDS = ["oso", "aguila", "delfin", "manati", "danta"]; // animales con los 7 pasos completos
const SECONDS = 60;
const PTS_ROUND = 15;

const ROUNDS = [
  { role: 1, tipo: "corto" },
  { role: 1, tipo: "completo" },
  { role: 2, tipo: "corto" },
  { role: 2, tipo: "completo" },
];

const INVENTO = ["el lugar", "los colores", "la forma del cuerpo", "lo que estaba haciendo", "el estilo del dibujo", "nada: todo estaba en el prompt"];

export function viewPareja(m, end) {
  const ms = mState(m.id);
  ms.rondas ??= 0;
  const wrap = h("section", { class: "pareja" });
  const b = buddy("Busquen una hoja y un lápiz para cada uno. ¿Listos?", "hi");
  // Animales de esta sesión: uno para cada pareja de rondas
  const r = rng();
  const animals = r.sample(IDS, 2);
  let i = Math.min(ms.rondas, ROUNDS.length) % ROUNDS.length;
  if (ms.done) i = 0;
  let timer = null;

  const stop = () => { if (timer) { clearInterval(timer); timer = null; } };

  const promptOf = (round) => {
    const id = animals[round.role - 1];
    return round.tipo === "corto" ? `Haz ${EJEMPLOS[id].art} ${EJEMPLOS[id].nombre}.` : promptCompleto(id);
  };

  const body = h("div", {});
  const steps = h("ol", { class: "pareja-rounds", "aria-label": "Rondas" });
  const paintSteps = () => put(steps, ROUNDS.map((rd, k) => h("li", { class: `${k < i || ms.done ? "ok" : ""} ${k === i && !ms.done ? "now" : ""}` },
    `Ronda ${k + 1}: ${rd.role === 1 ? "Persona A escribe" : "Persona B escribe"} · prompt ${rd.tipo}`)));

  // Paso 1 de la ronda: quien escribe ve el prompt (la IA no mira la pantalla)
  const showRound = () => {
    stop();
    paintSteps();
    const rd = ROUNDS[i];
    const id = animals[rd.role - 1];
    const text = promptOf(rd);
    const hidden = h("div", { class: "prompt-box sel pareja-secret", hidden: true }, text);
    const reveal = h("button", { class: "btn primary big", type: "button", onclick: () => { hidden.hidden = false; reveal.hidden = true; read.hidden = false; go.hidden = false; } }, "👀 Mostrar el prompt (solo quien escribe)");
    const read = canSpeak() ? h("button", { class: "btn ghost", type: "button", hidden: true, onclick: (e) => speak(text, e.currentTarget) }, "🔊 Que Honti lo lea en voz alta") : null;
    const go = h("button", { class: "btn lime big", type: "button", hidden: true, onclick: () => runTimer(rd, id, text) }, `⏱️ ¡A dibujar! (${SECONDS} segundos)`);
    b.say(rd.tipo === "corto"
      ? `Ronda ${i + 1}. Persona ${rd.role === 1 ? "A" : "B"}: tú escribes. La otra persona es la IA: que no mire la pantalla.`
      : `Ronda ${i + 1}: ahora el prompt completo, con los 7 pasos. Mismo animal. ¿Saldrá más parecido?`, "hi", true);
    put(body,
      h("div", { class: "card pareja-card" },
        h("h3", {}, rd.tipo === "corto" ? "📝 Prompt corto" : "📝 Prompt completo (7 pasos)"),
        h("p", {}, "🙈 La IA cierra los ojos o da la espalda. Quien escribe lee el prompt en voz alta, una sola vez y despacio."),
        h("p", {}, "🤐 La IA no puede preguntar nada. Solo dibuja lo que escuchó."),
        reveal, hidden, h("div", { class: "row" }, read, go)));
  };

  // Paso 2: cronómetro de dibujo
  const runTimer = (rd, id, text) => {
    let left = SECONDS;
    const clock = h("div", { class: "pareja-clock", role: "timer", "aria-live": "off" }, String(left));
    const done = h("button", { class: "btn primary", type: "button", onclick: () => compare(rd, id, text) }, "✋ Terminamos antes");
    b.say("¡A dibujar! Quien escribe no puede ayudar ni señalar.", "think");
    put(body, h("div", { class: "card pareja-card center" }, h("p", { class: "label" }, "⏱️ Tiempo para dibujar"), clock, done));
    timer = setInterval(() => {
      left -= 1;
      clock.textContent = String(left);
      if (left === 10) clock.classList.add("low");
      if (left <= 0) { stop(); compare(rd, id, text); }
    }, 1000);
  };

  // Paso 3: comparar con cómo es de verdad y reflexionar
  const compare = (rd, id, text) => {
    stop();
    const a = EJEMPLOS[id];
    const datos = STEPS.filter((st) => st.key !== "quien" && st.key !== "estilo" && st.key !== "no").map((st) => {
      const p = parts(id, st.key);
      return p ? h("li", {}, h("b", {}, `${st.q} `), `${p[0]} ${p[1]}`) : null;
    });
    const checks = INVENTO.map((t, k) => {
      const idc = `inv-${i}-${k}`;
      return h("label", { class: "a11y-opt pareja-check", for: idc }, h("input", { type: "checkbox", id: idc, value: t }), h("span", {}, t));
    });
    const better = rd.tipo === "completo" ? h("fieldset", { class: "pareja-q" },
      h("legend", {}, "¿Cuál dibujo se parece más al animal real?"),
      ...["El primero (prompt corto)", "El segundo (prompt completo)", "Quedaron iguales"].map((t, k) => h("label", { class: "a11y-opt" }, h("input", { type: "radio", name: `mejor-${i}`, value: t }), h("span", {}, t)))) : null;
    const err = h("p", { class: "error", role: "alert" });
    const next = h("button", { class: "btn primary big", type: "button", onclick: () => {
      const inv = checks.map((c) => c.querySelector("input")).filter((x) => x.checked).map((x) => x.value);
      if (!inv.length) { err.textContent = "Marquen al menos una opción: ¿qué tuvo que inventar la IA?"; return; }
      const mejor = better ? (better.querySelector("input:checked")?.value || "") : "";
      if (better && !mejor) { err.textContent = "Elijan cuál dibujo se parece más."; return; }
      finishRound(rd, id, inv, mejor);
    } }, "✅ Listo, seguimos");
    b.say("Comparen el dibujo con cómo es el animal de verdad. Sin burlas: la IA hizo lo que pudo con lo que escuchó. 💛", "hug");
    put(body, h("div", { class: "card pareja-card" },
      h("h3", {}, `${a.emoji} Así es ${a.art} ${a.nombre} de verdad`),
      h("ul", { class: "pareja-facts" }, datos),
      h("p", { class: "muted small" }, "El prompt que escuchó la IA:"), h("div", { class: "prompt-box sel" }, text), listenButton(() => text),
      h("fieldset", { class: "pareja-q" }, h("legend", {}, "¿Qué tuvo que inventar la IA porque el prompt no lo decía?"), checks),
      better, err, next));
  };

  const finishRound = (rd, id, inv, mejor) => {
    const nueva = !ms.done && i >= ms.rondas;
    if (nueva) ms.rondas = i + 1;
    const finished = nueva && ms.rondas >= ROUNDS.length;
    const res = customProgress(m, nueva && !S.teacherView ? PTS_ROUND : 0, finished, { ronda: i + 1, prompt_tipo: rd.tipo, animal: id, invento: inv.join("; "), mejor });
    i += 1;
    if (i >= ROUNDS.length) return summary(res.finished);
    if (rd.tipo === "completo") b.say("¡Cambio de papeles! Ahora la otra persona escribe y la que escribía es la IA.", "cheer", true);
    showRound();
  };

  const summary = (justFinished) => {
    paintSteps();
    if (justFinished) end.celebrate();
    b.say("¡Lo lograron! ¿Notaron la diferencia? Con un prompt corto la IA inventa; con los 7 pasos, se acerca a la realidad.", "cheer", true);
    put(body, h("div", { class: "card pareja-card" },
      h("h3", {}, "🏆 Lo que aprendimos"),
      h("ul", {},
        h("li", {}, "Con un prompt corto, la IA tiene que inventar casi todo."),
        h("li", {}, "Con los 7 pasos, el dibujo se parece más al animal real."),
        h("li", {}, "La IA no puede preguntarnos: por eso escribimos claro desde el principio.")),
      h("div", { class: "row" },
        h("button", { class: "btn ghost", type: "button", onclick: () => { i = 0; showRound(); } }, "🔁 Jugar otra vez"),
        end.nextLink())));
  };

  if (ms.done && ms.rondas >= ROUNDS.length) {
    put(body, h("div", { class: "card pareja-card" },
      h("p", {}, "✅ Ya completaron esta misión. Pueden jugar otra vez cuando quieran (con otros animales)."),
      h("div", { class: "row" }, h("button", { class: "btn primary", type: "button", onclick: () => { i = 0; showRound(); } }, "▶️ Jugar otra vez"), end.nextLink())));
    paintSteps();
  } else showRound();

  // Si se sale de la pantalla, el cronómetro se detiene.
  window.addEventListener("hashchange", stop, { once: true });

  put(wrap,
    h("h2", { class: "section-title" }, "🧑‍🤝‍🧑 IA humana"),
    h("p", { class: "muted" }, "Los puntos se suman a la cuenta con la que entraron en este computador."),
    steps, b.el, body);
  return wrap;
}
