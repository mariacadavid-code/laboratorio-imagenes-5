// Comunicación con el Apps Script. Sin API_URL funciona en "modo demo": imita al servidor en este navegador.
// Al servidor solo va texto: el código del estudiante, su progreso, sus mensajes a Honti y sus prompts. Nunca imágenes.
import { CFG, today } from "./util.js";
import { localReply } from "./chat-local.js";

let sesion = null;
let onExpired = () => {};
export const isDemo = () => !CFG.API_URL;
export const setSession = (s) => { sesion = s; };
export const setExpiredHandler = (fn) => { onExpired = fn; };

export async function call(action, payload = {}) {
  if (isDemo()) return demo(action, payload);
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), 30000);
  let j;
  try {
    // text/plain evita la "preflight" CORS que Apps Script no soporta.
    const res = await fetch(CFG.API_URL, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify({ action, sesion, ...payload }),
      signal: ctl.signal,
    });
    j = await res.json();
  } catch (e) {
    throw new Error(e.name === "AbortError" ? "El servidor está tardando mucho. Inténtalo otra vez en un momento." : "No hay conexión con el servidor. Revisa el internet e inténtalo otra vez.");
  } finally {
    clearTimeout(timer);
  }
  if (!j.ok) {
    if (/SESION_VENCIDA/.test(j.error || "")) { onExpired(); throw new Error("Tu sesión venció. Entra otra vez."); }
    throw new Error(j.error || "Error del servidor");
  }
  return j.data;
}

// ---------------- Modo demo ----------------
const DEMO_KEY = "lab5-demo-db";
const DEMO_CODES = ["PRUEBA-101", "PRUEBA-102"];
// Mismos premios que en 9°, más la clase de Gimkit. El costo de Gimkit está POR CONFIRMAR con la docente.
export const DEFAULT_PRIZES = [
  { id: "chocolatina", premio: "Chocolatina Jet pequeña", costo: 2500, tipo: "individual", max: 1, requisitos: [], descripcion: "Elige 1 solo dulce entre Jet, Jumbo o Bolitas de Jet." },
  { id: "jumbo", premio: "Chocolatina Jumbo pequeña", costo: 2500, tipo: "individual", max: 1, requisitos: [], descripcion: "Elige 1 solo dulce entre Jet, Jumbo o Bolitas de Jet." },
  { id: "bolitas-jet", premio: "Bolitas de Jet", costo: 2500, tipo: "individual", max: 1, requisitos: [], descripcion: "Elige 1 solo dulce entre Jet, Jumbo o Bolitas de Jet." },
  { id: "gimkit", premio: "Una clase de Gimkit", costo: 3000, tipo: "individual", max: 1, requisitos: [], descripcion: "Tu profe recibe la solicitud y la clase de Gimkit se hace en la semana 10." },
  { id: "competente", premio: "Vale por un \"competente\"", costo: 4000, tipo: "individual", max: 1, requisitos: ["misiones_todas"], descripcion: "Convierte una nota no competente en competente. Solo se puede reclamar una vez." },
  { id: "clase-libre", premio: "Clase libre", costo: 6000, tipo: "grupal", max: 1, requisitos: [], descripcion: "Se gana cuando el promedio de experiencia de todo el grupo llega a la meta." },
];
export const CANDY_IDS = ["chocolatina", "jumbo", "bolitas-jet"];
const CURIOSITY_PTS = 10;
const CURIOSITY_DAILY = 50;

function db() { try { return JSON.parse(localStorage.getItem(DEMO_KEY)) || { students: {}, canjes: [] }; } catch { return { students: {}, canjes: [] }; } }
function saveDb(d) { try { localStorage.setItem(DEMO_KEY, JSON.stringify(d)); } catch {} }
function stu(d, c) {
  d.students[c] ??= { state: null, curiosidad: 0, curDia: "", curHoy: 0, chatDia: "", chatHoy: 0, grupo: "5°B" };
  const s = d.students[c];
  if (s.curDia !== today()) { s.curDia = today(); s.curHoy = 0; }
  if (s.chatDia !== today()) { s.chatDia = today(); s.chatHoy = 0; }
  return s;
}

async function demo(action, p) {
  await new Promise((r) => setTimeout(r, 250));
  const d = db();
  const c = String(p.codigo || p.sesion || sesion || "").toUpperCase();
  if (action === "login" || action === "resume") {
    if (p.token) throw new Error("En el modo demo se entra con el código PRUEBA-101.");
    if (!DEMO_CODES.includes(c)) throw new Error("Ese código no aparece. Revísalo con tu profe. (En el modo demo usa PRUEBA-101).");
    const s = stu(d, c); saveDb(d);
    return { codigo: c, sesion: c, grupo: s.grupo, animal: null, state: s.state, curiosidad: s.curiosidad, curiosidadHoy: s.curHoy, curiosidadTope: CURIOSITY_DAILY, demo: true };
  }
  const s = stu(d, c);
  if (action === "save") { s.state = p.state; saveDb(d); return { ok: true }; }
  if (action === "chat") {
    if (s.chatHoy >= CFG.CHAT_DAILY_MSG) throw new Error("CHAT_LIMITE");
    s.chatHoy++;
    const rep = localReply(p.mensaje);
    // En el modo demo la "curiosidad" se decide con una regla simple; en el servidor la decide la IA.
    const done = Number(p.misionesHechas) || 0;
    let puntos = 0;
    if (rep.curiosa && done > 0 && s.curHoy < CURIOSITY_DAILY) { puntos = Math.min(CURIOSITY_PTS, CURIOSITY_DAILY - s.curHoy); s.curHoy += puntos; s.curiosidad += puntos; }
    saveDb(d);
    return { respuesta: rep.text, en_tema: rep.enTema, curiosa: rep.curiosa, puntos, curiosidad: s.curiosidad, curiosidadHoy: s.curHoy, curiosidadTope: CURIOSITY_DAILY, origen: "demo" };
  }
  if (action === "practice") throw new Error("IA_NO_ACTIVA");
  if (action === "prizesInfo") {
    const xp = (Number(s.state?.xp) || 0) + s.curiosidad;
    return { prizes: DEFAULT_PRIZES, canjes: d.canjes.filter((x) => x.codigo === c).map((x) => ({ premio: x.premio_id, estado: x.estado })), group: { nombre: s.grupo, promedio: xp }, xp };
  }
  if (action === "redeem") {
    const pr = DEFAULT_PRIZES.find((x) => x.id === p.prize?.id);
    if (!pr) throw new Error("Ese premio ya no existe.");
    if (pr.tipo === "grupal") throw new Error("Este premio es del grupo: tu profe lo coordina cuando el grupo llegue a la meta.");
    const xp = (Number(s.state?.xp) || 0) + s.curiosidad;
    if (xp < pr.costo) throw new Error(`Te faltan ${pr.costo - xp} puntos de experiencia.`);
    const mine = d.canjes.filter((x) => x.codigo === c);
    if (CANDY_IDS.includes(pr.id) && mine.some((x) => CANDY_IDS.includes(x.premio_id))) throw new Error("Ya elegiste tu dulce. Solo se puede uno.");
    if (mine.some((x) => x.premio_id === pr.id)) throw new Error("Ya pediste este premio.");
    d.canjes.push({ fecha: new Date().toISOString(), codigo: c, premio_id: pr.id, estado: "pendiente" });
    saveDb(d);
    return { ok: true };
  }
  throw new Error("Acción desconocida: " + action);
}
