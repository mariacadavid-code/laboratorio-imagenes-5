// Honti te orienta · Laboratorio de imágenes 5°. Enrutador y pantallas.
import { CFG, h, put, toast, modal, rng, fmtN } from "./util.js";
import * as api from "./api.js";
import { DEFAULT_PRIZES, CANDY_IDS } from "./api.js";
import { buddy } from "./honti.js";
import { initA11y, listenButton, stopSpeaking } from "./a11y.js";
import { MISSIONS, ROUTE, newExercise, nextInRoute } from "./missions.js";
import { viewSim } from "./sim.js";
import { viewPareja } from "./pareja.js";
import { videosFor } from "./videos.js";
import { viewEntrena } from "./entrena.js";
import { renderExercise } from "./exercises.js";
import { PERSONAL_RE, localReply } from "./chat-local.js";
import {
  S, defaultState, totalXp, mState, missionDone, missionOpen, missionsDoneCount, save, flush, award,
  markMissionSolved, markFail, aiState, aiResult, aiDailyLeft, PRACTICE_RANKS, practiceRank, BADGES, XP_BY_TYPE,
} from "./state.js";

const app = document.getElementById("app");
const topbar = document.getElementById("topbar");
const SESSION_KEY = "lab5-sesion";

// ---------------- Tema claro / oscuro ----------------
const THEME_KEY = "lab5-tema";
function applyTheme(t) {
  if (t === "light" || t === "dark") document.documentElement.dataset.theme = t;
  else delete document.documentElement.dataset.theme;
}
const getTheme = () => localStorage.getItem(THEME_KEY) || "auto";
function cycleTheme() {
  const next = { auto: "light", light: "dark", dark: "auto" }[getTheme()];
  localStorage.setItem(THEME_KEY, next);
  applyTheme(next);
  renderTopbar();
  toast(next === "auto" ? "🖥️ Tema automático (como tu computador)" : next === "light" ? "☀️ Modo claro" : "🌙 Modo oscuro");
}
const themeIcon = () => ({ auto: "🖥️", light: "☀️", dark: "🌙" }[getTheme()]);

// ---------------- Arranque ----------------
applyTheme(getTheme());
initA11y();
window.addEventListener("hashchange", route);
document.addEventListener("state-changed", renderTopbar);
window.addEventListener("pagehide", () => flush());

// ---------------- Entrada: cuenta del colegio (Google) o, como plan B, un código de la profe ----------------
// Con Google el estudiante entra directo: la primera vez el servidor lo inscribe solo (sin código).
// El correo queda solo en la hoja privada de la profe; nunca va a Gemini.
async function start() {
  const saved = sessionStorage.getItem(SESSION_KEY);
  if (saved) {
    api.setSession(saved);
    try { await enter({}, true, "resume"); return; } catch { sessionStorage.removeItem(SESSION_KEY); api.setSession(null); }
  }
  renderLogin();
}

let gisReady = false;
let pendingToken = null;
const googleOn = () => !!CFG.CLIENT_ID && !api.isDemo();
function waitForGis(fn, tries = 0) {
  if (window.google?.accounts?.id) return fn();
  if (tries > 80) return; // si Google no carga, queda la entrada con código
  setTimeout(() => waitForGis(fn, tries + 1), 150);
}
function initGis(autoPrompt = true) {
  if (!googleOn()) return;
  waitForGis(() => {
    if (!gisReady) {
      google.accounts.id.initialize({ client_id: CFG.CLIENT_ID, callback: onCredential, hd: CFG.DOMAIN, auto_select: true, itp_support: true, cancel_on_tap_outside: false });
      gisReady = true;
    }
    const slot = document.getElementById("gbtn");
    if (slot) google.accounts.id.renderButton(slot, { theme: "filled_blue", size: "large", shape: "pill", text: "signin_with", locale: "es", width: 280 });
    if (autoPrompt && !S.codigo) google.accounts.id.prompt();
  });
}
function jwtEmail(token) {
  try {
    const part = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    return JSON.parse(decodeURIComponent(atob(part).split("").map((c) => "%" + c.charCodeAt(0).toString(16).padStart(2, "0")).join(""))).email || "";
  } catch { return ""; }
}
async function onCredential(resp) {
  if (S.codigo) return;
  const email = jwtEmail(resp.credential).toLowerCase();
  if (!email.endsWith("@" + CFG.DOMAIN)) {
    google.accounts.id.disableAutoSelect();
    return renderLogin(`Esa cuenta no es del colegio. Entra con tu correo @${CFG.DOMAIN}.`, false);
  }
  put(app, h("p", { class: "loading center" }, "🐾 Entrando con tu cuenta del colegio…"));
  try { await enter({ token: resp.credential }); }
  catch (x) { renderLogin(x.message, false); }
}

async function enter(payload, quiet, action = "login") {
  if (payload.codigo != null) {
    const c = String(payload.codigo).trim().toUpperCase().replace(/\s+/g, "");
    if (!/^[A-Z0-9-]{4,20}$/.test(c)) throw new Error("Escribe el código tal como te lo dio tu profe.");
    payload = { ...payload, codigo: c };
  }
  const d = await api.call(action, payload);
  if (d.vincular) { pendingToken = payload.token; renderLink(); return; }
  pendingToken = null;
  api.setSession(d.sesion);
  sessionStorage.setItem(SESSION_KEY, d.sesion);
  S.codigo = d.codigo;
  S.grupo = d.grupo || "";
  S.animal = d.animal || null;
  S.state = { ...defaultState(), ...(d.state || {}) };
  S.curiosidad = Number(d.curiosidad) || 0;
  S.curHoy = Number(d.curiosidadHoy) || 0;
  S.curTope = Number(d.curiosidadTope) || 50;
  S.demo = !!d.demo || api.isDemo();
  if (!quiet) toast(d.nuevo ? "🐾 ¡Bienvenido al laboratorio! Ya quedaste inscrito." : "🐾 ¡Hola! Ya entraste.", "win", 5000);
  if (!location.hash || location.hash === "#/") location.hash = "#/inicio";
  else route();
}

api.setExpiredHandler(() => {
  sessionStorage.removeItem(SESSION_KEY);
  api.setSession(null);
  S.codigo = null;
  renderLogin("Tu sesión terminó. Entra otra vez.");
});

function logout() {
  flush();
  stopSpeaking();
  sessionStorage.removeItem(SESSION_KEY);
  api.setSession(null);
  if (googleOn() && window.google?.accounts?.id) google.accounts.id.disableAutoSelect();
  S.codigo = null;
  S.state = defaultState();
  location.hash = "";
  renderLogin("", false);
}

// ---------------- Barra superior ----------------
function renderTopbar() {
  if (!S.codigo) { topbar.hidden = true; return; }
  topbar.hidden = false;
  const cur = location.hash.split("/")[1] || "inicio";
  const link = (href, label, key) => h("a", { href, class: `nav-link ${cur === key ? "active" : ""}`, "aria-current": cur === key ? "page" : null }, label);
  const rk = practiceRank(aiState().level);
  put(topbar,
    h("a", { class: "brand", href: "#/inicio", "aria-label": "Inicio" }, h("img", { src: "img/logo-ser-school.png", alt: "Ser School" })),
    h("nav", { "aria-label": "Menú principal" },
      link("#/inicio", "🏠 Inicio", "inicio"),
      link("#/misiones", "🗺️ Misiones", "misiones"),
      link("#/honti", "💬 Charla con Honti", "honti"),
      link("#/premios", "🎁 Premios", "premios")),
    h("span", { class: "rank-chip", title: "Tu rango en la práctica a la medida" }, `${rk.emoji} ${rk.name}`),
    h("div", { class: "pts", title: "Tu experiencia acumulada. Nunca se gasta y cuenta para los premios." }, h("b", {}, fmtN(totalXp())), " puntos"),
    h("button", { type: "button", class: "btn ghost icon-btn", onclick: cycleTheme, "aria-label": "Cambiar entre modo claro, oscuro o automático", title: "Claro / oscuro" }, themeIcon()),
    h("button", { type: "button", class: "btn ghost icon-btn", onclick: logout, title: "Salir", "aria-label": "Salir" }, "🚪 Salir"));
}

// ---------------- Enrutador ----------------
function route() {
  stopSpeaking();
  if (!S.codigo) { renderLogin(); return; }
  renderTopbar();
  const parts = location.hash.replace(/^#\/?/, "").split("/");
  const [page, a, b] = parts;
  const view =
    page === "misiones" ? viewMissions() :
    page === "m" && b === "medida" ? viewTailored(Number(a)) :
    page === "m" ? viewMission(Number(a)) :
    page === "honti" ? viewChat() :
    page === "premios" ? viewPrizes() :
    viewHome();
  put(app, S.demo ? h("div", { class: "banner demo-banner" }, "🧪 Modo demo: todo se guarda solo en este navegador y Honti usa respuestas fijas.") : null, view);
  app.focus({ preventScroll: true });
  window.scrollTo(0, 0);
}

const listen = (text) => listenButton(() => (typeof text === "function" ? text() : text));
const currentMission = () => ROUTE.find((m) => !missionDone(m.id)) || null;

// ---------------- Portada y registro ----------------
function codeForm(onCode, label = "🔑 Escribe tu código", btnText = "Entrar 🐾") {
  const err = h("p", { class: "error", role: "alert" });
  const input = h("input", { class: "text-input code-input", id: "codigo", autocomplete: "off", spellcheck: "false", maxlength: "20", placeholder: "Ej: NUBE-123", "aria-describedby": "codigo-ayuda" });
  const btn = h("button", { class: "btn primary big", type: "submit" }, btnText);
  const form = h("form", { class: "login-form", onsubmit: async (e) => {
    e.preventDefault();
    err.textContent = "";
    btn.disabled = true;
    btn.textContent = "Entrando…";
    try { await onCode(input.value); }
    catch (x) { err.textContent = x.message; btn.disabled = false; btn.textContent = btnText; input.focus(); }
  } },
    h("label", { for: "codigo", class: "label" }, label),
    input,
    h("p", { id: "codigo-ayuda", class: "muted small" }, "Tu profe te da el código. No escribas tu nombre."),
    btn, err);
  return { form, input };
}

function loginShell(...cardContent) {
  const intro = "¡Hola! Soy Honti. Aquí vas a aprender a pedirle imágenes a una IA, con tu animal en peligro. Todo se aprende practicando, en misiones.";
  const b = buddy(intro, "hi", { body: true });
  put(app,
    h("section", { class: "hero2 login-hero" },
      h("span", { class: "tagpill lime" }, "5° · Innovación con Sentido Humano"),
      h("h1", {}, h("span", { class: "h1-top" }, "Honti te orienta"), h("em", {}, "Laboratorio de imágenes")),
      b.el,
      listen(intro),
      h("div", { class: "card login-card" }, cardContent),
      api.isDemo() ? h("p", { class: "muted small" }, "🧪 Modo demo: usa el código PRUEBA-101.") : null));
}

function renderLogin(msg = "", autoPrompt = true) {
  topbar.hidden = true;
  const { form, input } = codeForm((v) => enter({ codigo: v }));
  if (!googleOn()) {
    loginShell(msg ? h("p", { class: "error", role: "alert" }, msg) : null, form);
    input.focus();
    return;
  }
  loginShell(
    h("p", { class: "label" }, "🏫 Entra con tu cuenta del colegio"),
    h("div", { id: "gbtn", class: "gbtn" }),
    msg ? h("p", { class: "error", role: "alert" }, msg) : null,
    h("p", { class: "muted small" }, "Toca el botón azul y elige tu correo @serschool.edu.co. No necesitas código."),
    h("details", { class: "code-alt" }, h("summary", {}, "¿Tu profe te dio un código? Úsalo aquí"), form));
  initGis(autoPrompt);
}

// Primera vez con Google: unir la cuenta a su código.
function renderLink() {
  topbar.hidden = true;
  const { form, input } = codeForm((v) => enter({ token: pendingToken, codigo: v }), "🔗 Es tu primera vez: escribe tu código", "Unir y entrar 🐾");
  loginShell(
    h("p", { class: "muted" }, "Solo esta vez. Así Honti sabe cuál es tu progreso y la próxima vez entras solo con tu cuenta del colegio."),
    form);
  input.focus();
}

// ---------------- Inicio ----------------
function viewHome() {
  const cur = currentMission();
  const done = missionsDoneCount();
  const msg = cur
    ? (done === 0 ? `¡Hola! Hoy empezamos con la misión ${cur.id}: ${cur.title} ¡Tú puedes!` : `¡Hola otra vez! Vas muy bien. Te toca la misión ${cur.id}: ${cur.title}`)
    : "¡Terminaste todas las misiones abiertas! Practica a la medida o charla conmigo.";
  const b = buddy(msg, done ? "cheer" : "hi", { body: true });
  const rk = practiceRank(aiState().level);
  return h("div", { class: "home" },
    h("section", { class: "hero2" },
      b.el, listen(msg),
      h("div", { class: "hero-actions" },
        cur ? h("a", { class: "btn primary big", href: `#/m/${cur.id}` }, `▶️ Ir a la misión ${cur.id}`) : h("a", { class: "btn primary big", href: "#/misiones" }, "🗺️ Ver misiones"),
        h("a", { class: "btn lime big", href: "#/honti" }, "💬 Charla con Honti"))),
    h("div", { class: "goals" },
      h("div", { class: "goal now" }, h("div", { class: "goal-label" }, "MISIONES"), h("div", { class: "goal-big" }, `${done} de ${ROUTE.length}`),
        h("div", { class: "dots", "aria-hidden": "true" }, ROUTE.map((m) => h("span", { class: `dot ${missionDone(m.id) ? "ok" : ""} ${cur?.id === m.id ? "now" : ""}` })))),
      h("div", { class: "goal" }, h("div", { class: "goal-label" }, "EXPERIENCIA"), h("div", { class: "goal-big" }, `${fmtN(totalXp())} puntos`),
        h("div", { class: "goal-note" }, `Incluye ${fmtN(S.curiosidad)} puntos de curiosidad.`)),
      h("div", { class: "goal" }, h("div", { class: "goal-label" }, "RANGO"), h("div", { class: "goal-big" }, `${rk.emoji} ${rk.name}`),
        h("div", { class: "goal-note" }, "Sube practicando a la medida con Honti."))),
    routeCard());
}

function routeCard() {
  return h("section", { class: "card route" },
    h("div", { class: "tp-head" }, h("h2", {}, "🗺️ Tu ruta")),
    h("div", { class: "route-grid" }, MISSIONS.map((m) => {
      const open = !m.soon && missionOpen(m.id);
      const cls = m.soon ? "lock soon" : missionDone(m.id) ? "done" : open ? (currentMission()?.id === m.id ? "cur" : "") : "lock";
      const inner = [h("div", { class: "rdot", "aria-hidden": "true" }, missionDone(m.id) ? "✅" : m.emoji), h("div", { class: "rnum" }, `M${m.num}`), h("div", { class: "rsub" }, m.title),
        m.soon ? h("small", { class: "muted" }, "Próximamente") : !open ? h("small", { class: "muted" }, "🔒 Termina la anterior") : null];
      return open ? h("a", { class: `rnode ${cls}`, href: `#/m/${m.id}` }, inner) : h("div", { class: `rnode ${cls}`, "aria-disabled": "true" }, inner);
    })));
}

function viewMissions() {
  return h("div", {}, h("h1", {}, "🗺️ Misiones"), h("p", { class: "muted" }, "Cada misión tiene una ficha corta y práctica sin fin. Puedes repetirlas cuando quieras."), routeCard());
}

// ---------------- Misión ----------------
function viewMission(id) {
  const m = MISSIONS.find((x) => x.id === id);
  if (!m || m.soon) return notFound("Esa misión todavía no está lista.");
  if (!missionOpen(id)) return notFound("Primero termina la misión anterior. ¡Vas bien!");
  if (m.kind) {
    const views = { sim: viewSim, pareja: viewPareja, entrena: viewEntrena };
    return missionFrame(m, views[m.kind](m, missionEnd(m)));
  }
  const ms = mState(id);
  ms.read = true;

  const ficha = h("section", { class: "card ficha" },
    h("div", { class: "ex-head" }, h("h2", {}, "📒 Ficha"), listen(() => m.ficha.map((c) => (c.year ? `${c.year}. ` : "") + c.text).join(". "))),
    h("div", { class: `ficha-grid ${m.timeline ? "timeline" : ""}` }, m.ficha.map((c) => h("article", { class: `fcard ${c.copy ? "copy" : ""} ${c.example ? "example" : ""}` },
      h("div", { class: "fcard-icon", "aria-hidden": "true" }, c.icon),
      h("div", {},
        c.year && h("div", { class: "fyear" }, c.year),
        c.copy && h("div", { class: "fcopy" }, "✏️ Cópialo en tu cuaderno"),
        h("p", { class: c.example ? "sel" : "" }, c.text)),
      listen(c.text)))));

  const practice = h("section", { class: "practice" });
  const b = buddy("Lee con calma. Aquí estoy si me necesitas.", "hi");
  let r = rng();
  let last = -1;

  const progress = () => {
    const n = Math.min(ms.solved, CFG.MISSION_GOAL);
    return ms.done
      ? h("div", { class: "banner done-banner" }, h("span", {}, "🏅 ¡Misión completa! Ahora es práctica libre: siempre hay una nueva."),
          h("span", { class: "row", style: { margin: 0 } },
            h("a", { class: "btn lime", href: `#/m/${id}/medida` }, "🤖 Práctica a la medida"),
            nextMission(id) && h("a", { class: "btn primary", href: `#/m/${nextMission(id).id}` }, `Siguiente: M${nextMission(id).num} ▶️`)))
      : h("div", { class: "mission-progress" },
          h("span", {}, `Resuelve ${CFG.MISSION_GOAL} ejercicios para completar la misión:`),
          h("span", { class: "dots", role: "img", "aria-label": `${n} de ${CFG.MISSION_GOAL}` }, Array.from({ length: CFG.MISSION_GOAL }, (_, i) => h("span", { class: `dot ${i < n ? "ok" : ""} ${i === n ? "now" : ""}` }))));
  };

  const next = () => {
    const ex = newExercise(m, r, 1, last);
    last = ex.gi;
    let failedOnce = false;
    const nextBtn = h("button", { class: "btn primary big", type: "button", hidden: true, onclick: next }, "➡️ Otra práctica");
    const exEl = renderExercise(ex, {
      buddy: b,
      onSolved: ({ firstTry, usedHint }) => {
        const { gain, finished } = markMissionSolved(m, ex, { firstTry, usedHint });
        if (finished) {
          b.say(`¡Lo lograste! Completaste la misión ${m.num}. ${nextMission(id) ? "La siguiente ya está abierta." : ""}`, "cheer", true);
          confetti();
        } else b.say(gain ? `¡Bien hecho! +${gain} puntos.` : "¡Bien hecho! Sigue practicando.", "cheer", true);
        put(prog, progress());
        nextBtn.hidden = false;
        nextBtn.focus();
      },
      onFail: () => { if (!failedOnce) { failedOnce = true; markFail(m, ex); } },
    });
    put(slot, exEl.el, h("div", { class: "row center" }, nextBtn));
  };
  const prog = h("div", {}, progress());
  const slot = h("div", {});
  put(practice, h("h2", { class: "section-title" }, "🎯 Practica"), prog, b.el, slot);
  next();
  save();
  return h("div", { class: "mission-page" },
    h("nav", { class: "crumbs", "aria-label": "Ruta" }, h("a", { href: "#/misiones" }, "🗺️ Misiones"), " › ", `Misión ${m.num}`),
    h("div", { class: "mission-head" }, h("span", { class: "m-emoji", "aria-hidden": "true" }, m.emoji), h("div", {}, h("div", { class: "m-num" }, `Misión ${m.num}`), h("h1", {}, m.title))),
    ficha, videosFor(id), practice);
}
const nextMission = (id) => nextInRoute(id);

// Marco común de las misiones con pantalla propia: migas, título, ficha corta y el contenido.
function missionFrame(m, content) {
  mState(m.id).read = true;
  return h("div", { class: "mission-page" },
    h("nav", { class: "crumbs", "aria-label": "Ruta" }, h("a", { href: "#/misiones" }, "🗺️ Misiones"), " › ", `Misión ${m.num}`),
    h("div", { class: "mission-head" }, h("span", { class: "m-emoji", "aria-hidden": "true" }, m.emoji), h("div", {}, h("div", { class: "m-num" }, `Misión ${m.num}`), h("h1", {}, m.title))),
    h("section", { class: "card ficha" },
      h("div", { class: "ex-head" }, h("h2", {}, "📒 Cómo funciona"), listen(() => m.ficha.map((c) => c.text).join(". "))),
      h("div", { class: "ficha-grid" }, m.ficha.map((c) => h("article", { class: "fcard" },
        h("div", { class: "fcard-icon", "aria-hidden": "true" }, c.icon), h("div", {}, h("p", {}, c.text)))))),
    videosFor(m.id),
    content);
}

// Lo que se muestra al completar una misión con pantalla propia.
function missionEnd(m) {
  return {
    done: () => missionDone(m.id),
    celebrate: () => { confetti(); renderTopbar(); },
    nextLink: () => {
      const n = nextMission(m.id);
      return n ? h("a", { class: "btn primary", href: `#/m/${n.id}` }, `Siguiente: M${n.num} ▶️`) : null;
    },
  };
}

// ---------------- Práctica a la medida (igual que en 9°) ----------------
function validAI(e) {
  if (!e || typeof e !== "object" || typeof e.q !== "string" || e.q.length > 300) return false;
  if (e.type === "choice") return Array.isArray(e.options) && e.options.length >= 2 && e.options.length <= 4 && e.options.every((o) => typeof o === "string" && o.length <= 200) && Number.isInteger(e.answer) && e.answer >= 0 && e.answer < e.options.length;
  if (e.type === "fill") return Array.isArray(e.parts) && e.parts.length <= 7 && e.parts.some((p) => p && typeof p === "object") &&
    e.parts.every((p) => typeof p === "string" ? p.length <= 200 : p && Array.isArray(p.opts) && p.opts.length >= 2 && p.opts.length <= 4 && p.opts.includes(p.a));
  return false;
}

function viewTailored(id) {
  const m = MISSIONS.find((x) => x.id === id);
  if (!m || m.soon || m.kind) return notFound("Esa misión todavía no está lista.");
  if (!missionDone(id) && !S.teacherView) return notFound("La práctica a la medida se abre cuando completas la misión.");
  const a = aiState();
  const b = buddy("Déjame pensar un ejercicio a tu medida…", "think");
  const scale = h("div", { class: "ai-scale", role: "img" });
  const pips = h("div", { class: "ai-pips", "aria-hidden": "true" });
  const left = h("p", { class: "muted small" });
  const slot = h("div", {});
  const seen = [];
  const paint = () => {
    scale.setAttribute("aria-label", `Rango ${practiceRank(a.level).name}, nivel ${a.level} de 5`);
    put(scale, PRACTICE_RANKS.map((x) => h("div", { class: x.level === a.level ? "on" : x.level < a.level ? "past" : "" }, h("b", {}, x.emoji), h("span", {}, x.name), h("span", {}, `${CFG.AI_XP[x.level - 1]} pts`))));
    put(pips, [0, 1, 2].map((i) => h("i", { class: i < a.ok ? "y" : i < a.no ? "n" : "" })));
    const l = aiDailyLeft();
    left.textContent = `Hoy te quedan ${Math.max(0, l.ex)} ejercicios y ${Math.max(0, l.xp)} puntos de práctica a la medida. 3 aciertos seguidos sin pista te suben de rango.`;
  };
  const load = async () => {
    paint();
    if (aiDailyLeft().ex <= 0) {
      b.say("¡Practicaste mucho hoy! Mañana hay más. Mientras tanto, puedes seguir en la práctica libre de la misión.", "cheer");
      put(slot, h("div", { class: "row center" }, h("a", { class: "btn primary", href: `#/m/${id}` }, "Ir a la práctica libre")));
      return;
    }
    b.say("Déjame pensar un ejercicio a tu medida…", "think");
    put(slot, h("p", { class: "loading center" }, "🐾 Preparando…"));
    let ex = null;
    try {
      const d = await api.call("practice", { mision: id, nivel: a.level, tema: m.tema, ficha: m.ficha.map((c) => c.text).join(" "), excluir: seen });
      if (validAI(d.ejercicio)) { ex = { ...d.ejercicio, origen: "ia", hints: d.ejercicio.pista ? [d.ejercicio.pista] : null }; seen.push(d.id); }
    } catch (e) { /* sin IA: se usa el banco */ }
    if (!ex) ex = { ...newExercise(m, rng(), a.level), origen: "banco" };
    b.say(ex.origen === "ia" ? "Lo hice pensando en ti. Lee con calma." : "Aquí tienes uno del banco de Honti, a tu nivel.", "hi");
    let counted = false;
    const nextBtn = h("button", { class: "btn primary big", type: "button", hidden: true, onclick: load }, "➡️ Otro a mi medida");
    const exEl = renderExercise(ex, {
      buddy: b,
      onSolved: ({ usedHint }) => {
        const res = aiResult(m, ex, { ok: true, usedHint });
        b.say(res.moved > 0 ? `¡Subiste a ${practiceRank(res.level).name}! Te lo ganaste con práctica.` : res.gain ? `¡Bien hecho! +${res.gain} puntos.` : "¡Bien hecho! Hoy ya llegaste al tope de puntos.", "cheer", true);
        if (res.moved > 0) confetti();
        paint(); renderTopbar();
        nextBtn.hidden = false; nextBtn.focus();
      },
      onFail: () => {
        if (counted) return;
        counted = true;
        const res = aiResult(m, ex, { ok: false });
        if (res.moved < 0) b.say(`Vamos a practicar en ${practiceRank(res.level).name} un rato. Así se aprende con calma.`, "hug");
        paint();
      },
    });
    put(slot, exEl.el, h("div", { class: "row center" }, nextBtn));
  };
  load();
  return h("div", { class: "ai" },
    h("nav", { class: "crumbs", "aria-label": "Ruta" }, h("a", { href: `#/m/${id}` }, `Misión ${m.num}`), " › ", "Práctica a la medida"),
    h("h1", {}, `🤖 Práctica a la medida · ${m.title}`),
    h("section", { class: "card" }, scale, pips, left),
    b.el, slot);
}

// ---------------- Charla con Honti ----------------
const chatLog = [];
function viewChat() {
  const done = missionsDoneCount();
  const list = h("div", { class: "chat-list", role: "log", "aria-live": "polite", "aria-label": "Conversación con Honti" });
  const meter = h("p", { class: "cur-meter" });
  const paintMeter = () => {
    put(meter, h("span", {}, "🔎 Puntos de curiosidad hoy: "), h("b", {}, `${S.curHoy} de ${S.curTope}`),
      done ? null : h("span", { class: "muted" }, " · Se activan cuando completes tu primera misión."));
  };
  const bubble = (who, text) => h("div", { class: `msg ${who}` },
    who === "honti" ? h("img", { src: "img/honti-cabeza.png", alt: "", class: "msg-av" }) : h("span", { class: "msg-av me", "aria-hidden": "true" }, "🧒"),
    h("div", { class: "msg-text" }, h("span", { class: "sr-only" }, who === "honti" ? "Honti dice: " : "Tú dices: "), text, who === "honti" ? listen(text) : null));
  const paintList = () => {
    put(list, chatLog.length ? chatLog.map((x) => bubble(x.who, x.text)) : bubble("honti", "¡Hola! Pregúntame sobre prompts, imágenes con IA, la historia de la IA, las empresas que la crean o tu animal en peligro. 🐾"));
    list.scrollTop = list.scrollHeight;
  };
  const input = h("input", { class: "text-input", id: "chat-in", maxlength: String(CFG.CHAT_MAX_LEN), autocomplete: "off", placeholder: "Escribe tu pregunta…" });
  const send = h("button", { class: "btn primary", type: "submit" }, "Enviar ➤");
  const counter = h("span", { class: "muted small" }, `0/${CFG.CHAT_MAX_LEN}`);
  input.addEventListener("input", () => { counter.textContent = `${input.value.length}/${CFG.CHAT_MAX_LEN}`; });
  const form = h("form", { class: "chat-form", onsubmit: async (e) => {
    e.preventDefault();
    const text = input.value.trim().slice(0, CFG.CHAT_MAX_LEN);
    if (!text) return;
    if (PERSONAL_RE.test(text)) {
      chatLog.push({ who: "honti", text: "Ese mensaje parece tener datos personales, así que no lo envié. Pregúntame sin tu nombre, dirección, teléfono ni correo. 🐾" });
      paintList();
      return;
    }
    chatLog.push({ who: "me", text });
    input.value = ""; counter.textContent = `0/${CFG.CHAT_MAX_LEN}`;
    paintList();
    send.disabled = true;
    const typing = h("p", { class: "muted small typing" }, "Honti está pensando…");
    list.append(typing);
    try {
      const d = await api.call("chat", { mensaje: text, historial: chatLog.slice(-7, -1), misionesHechas: done });
      chatLog.push({ who: "honti", text: d.respuesta });
      if (typeof d.curiosidad === "number") { S.curiosidad = d.curiosidad; S.curHoy = Number(d.curiosidadHoy) || 0; S.curTope = Number(d.curiosidadTope) || S.curTope; }
      if (d.puntos > 0) {
        toast(`🔎 ¡Pregunta curiosa! +${d.puntos} puntos de curiosidad`, "win", 5000);
        award("curioso");
        save();
      }
    } catch (x) {
      const rep = localReply(text);
      chatLog.push({ who: "honti", text: x.message === "CHAT_LIMITE" ? "Hoy ya conversamos mucho. ¡Mañana seguimos! 🐾" : rep.text });
    }
    send.disabled = false;
    paintList(); paintMeter(); renderTopbar();
    input.focus();
  } },
    h("label", { for: "chat-in", class: "sr-only" }, "Tu pregunta para Honti"), input, send);
  paintList(); paintMeter();
  setTimeout(() => input.focus(), 0);
  const help = "Honti responde sobre prompts, imágenes con IA, la IA, y tu animal y su amenaza. Si preguntas algo curioso del tema, Honti lo nota y te da puntos de curiosidad. Los puntos se ganan después de completar misiones, con un tope por día. No escribas tu nombre ni datos personales.";
  return h("div", { class: "chat-page" },
    h("div", { class: "ex-head" }, h("h1", {}, "💬 Charla con Honti"), listen(help)),
    h("p", { class: "muted" }, "Pregúntale a Honti sobre prompts, imágenes con IA, la IA y tu animal en peligro. 🔒 No escribas tu nombre ni datos personales."),
    meter,
    h("section", { class: "card chat-card" }, list, form, h("div", { class: "row", style: { justifyContent: "flex-end", marginTop: "4px" } }, counter)),
    h("p", { class: "muted small" }, "💡 ¿Cómo gano puntos de curiosidad? Primero completa misiones. Después, en tu casa o en otro momento, pregúntale a Honti cosas que de verdad quieras saber del tema. Honti decide si la pregunta es curiosa."));
}

// ---------------- Premios ----------------
function viewPrizes() {
  const wrap = h("div", { class: "prizes" }, h("p", { class: "loading center" }, "🎁 Cargando premios…"));
  (async () => {
    let info;
    try { info = await api.call("prizesInfo", {}); }
    catch (e) { info = { prizes: DEFAULT_PRIZES, canjes: [], group: null }; toast("No pude cargar los premios del servidor. Te muestro la lista general.", "warn"); }
    const mine = info.canjes || [];
    const xp = totalXp();
    const allDone = ROUTE.every((m) => missionDone(m.id));
    const candyTaken = mine.some((c) => CANDY_IDS.includes(c.premio));
    const card = (p) => {
      const group = p.tipo === "grupal";
      const have = group ? Math.round(info.group?.promedio || 0) : xp;
      const pct = Math.min(100, Math.round((have / p.costo) * 100));
      const asked = mine.find((c) => c.premio === p.id);
      const reqs = (p.requisitos || []).map((r) => r === "misiones_todas" ? { ok: allDone, t: `Completar las ${ROUTE.length} misiones` } : { ok: true, t: r });
      const blocked = group || asked || (CANDY_IDS.includes(p.id) && candyTaken) || have < p.costo || reqs.some((x) => !x.ok);
      return h("article", { class: "card prize2" },
        h("div", { class: "art", "aria-hidden": "true" }, prizeIcon(p.id)),
        h("h3", {}, p.premio),
        h("p", { class: "cost" }, fmtN(p.costo), " ", h("small", {}, group ? "puntos de promedio del grupo" : "puntos")),
        h("p", { class: "meta" }, p.descripcion),
        h("div", { class: "bar", role: "img", "aria-label": `${pct}%` }, h("i", { style: { width: pct + "%" } })),
        h("p", { class: "meta" }, group ? `Promedio de tu grupo: ${fmtN(have)} de ${fmtN(p.costo)}.` : have >= p.costo ? "¡Ya tienes la experiencia!" : `Tienes ${fmtN(have)} · te faltan ${fmtN(p.costo - have)}.`),
        reqs.length ? h("ul", { class: "reqs" }, reqs.map((x) => h("li", { class: x.ok ? "ok" : "" }, h("span", { class: "ck" }, x.ok ? "✓" : "·"), x.t))) : null,
        group ? h("p", { class: "meta" }, "Tu profe la coordina cuando el grupo llegue a la meta.") :
          h("button", { class: "btn primary", type: "button", disabled: !!blocked, onclick: () => ask(p) },
            asked ? (asked.estado === "entregado" ? "✅ Entregado" : "⏳ Solicitud enviada") : CANDY_IDS.includes(p.id) && candyTaken ? "Ya elegiste tu dulce" : "Pedir este premio"));
    };
    const ask = (p) => modal({
      title: "¿Quieres pedir este premio?",
      body: h("div", {}, h("p", {}, h("b", {}, `${prizeIcon(p.id)} ${p.premio}`)), h("p", {}, CANDY_IDS.includes(p.id) ? "Solo puedes elegir 1 dulce entre Jet, Jumbo o Bolitas de Jet. Tu experiencia sigue igual." : "Tu experiencia sigue igual: no se gasta."),
        p.id === "gimkit" ? h("p", {}, "El sitio solo registra tu solicitud. Tu profe organiza la clase de Gimkit en la semana 10.") : h("p", {}, "Tu profe recibirá la solicitud.")),
      actions: [
        { label: "Cancelar", kind: "ghost" },
        { label: "Sí, pedirlo", kind: "primary", onclick: () => { (async () => {
          try { await api.call("redeem", { prize: { id: p.id }, resumen: `misiones: ${missionsDoneCount()}/${ROUTE.length} · puntos: ${totalXp()}` }); toast("🎁 ¡Listo! Tu profe recibió la solicitud.", "win", 5000); route(); }
          catch (e) { toast(e.message, "error", 6000); }
        })(); } },
      ],
    });
    const rk = aiState().level;
    put(wrap,
      h("h1", {}, "🎁 Premios"),
      h("p", { class: "muted" }, "Tu experiencia se acumula y nunca se gasta. Viene de las misiones, de la práctica a la medida y de tus preguntas curiosas."),
      h("div", { class: "prize-grid2" }, (info.prizes || DEFAULT_PRIZES).map(card)),
      h("section", { class: "card" }, h("h2", {}, "🌊 Rangos de práctica"),
        h("ol", { class: "ranks" }, PRACTICE_RANKS.map((x) => h("li", { class: x.level === rk ? "current" : "" }, `${x.emoji} ${x.name} · ${CFG.AI_XP[x.level - 1]} puntos por ejercicio`))),
        h("p", { class: "muted small" }, `Ejercicios de misión: ${XP_BY_TYPE.choice} a ${XP_BY_TYPE.fix} puntos (+5 si aciertas al primer intento sin pista). Práctica a la medida: máximo ${CFG.AI_DAILY_EX} ejercicios y ${CFG.AI_DAILY_XP} puntos al día. Curiosidad: máximo ${S.curTope} puntos al día.`)),
      h("section", { class: "card" }, h("h2", {}, "🏅 Tus medallas"),
        h("div", { class: "badge-grid" }, Object.entries(BADGES).map(([k, b]) => h("div", { class: `badge ${S.state.badges.includes(k) ? "earned" : ""}` },
          h("span", { class: "b-emoji", "aria-hidden": "true" }, b.emoji), h("b", {}, b.name), h("small", {}, b.desc), h("span", { class: "sr-only" }, S.state.badges.includes(k) ? "(ganada)" : "(por ganar)"))))));
  })();
  return wrap;
}
const prizeIcon = (id) => ({ chocolatina: "🍫", jumbo: "🍫", "bolitas-jet": "🟤", gimkit: "🎮", competente: "📜", "clase-libre": "🎉" }[id] || "🎁");

// ---------------- Varios ----------------
function notFound(msg) {
  const b = buddy(msg, "hug");
  return h("div", { class: "center" }, b.el, h("p", {}, h("a", { class: "btn primary", href: "#/misiones" }, "🗺️ Volver a las misiones")));
}

function confetti() {
  if (document.documentElement.classList.contains("a11y-calm") || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const box = h("div", { class: "confetti", "aria-hidden": "true" });
  const colors = ["#C7EF39", "#26588C", "#36424F", "#ffffff", "#ffd479"];
  for (let i = 0; i < 60; i++) box.append(h("i", { style: { left: Math.random() * 100 + "%", background: colors[i % colors.length], animationDelay: Math.random() * 0.6 + "s" } }));
  document.body.append(box);
  setTimeout(() => box.remove(), 2600);
}

start();
