// Progreso del estudiante: experiencia, misiones, práctica a la medida y medallas.
// Puntos y rangos iguales a 9°: los ejercicios de misión dan puntos por tipo; la práctica a la medida da puntos por rango.
import { call } from "./api.js";
import { CFG, toast, today } from "./util.js";
import { ROUTE } from "./missions.js";

export const XP_BY_TYPE = { choice: 10, fill: 10, match: 10, order: 15, fix: 20 };
export const FIRST_TRY_BONUS = 5;

// Rangos del Hontanar (los mismos de 9°).
export const PRACTICE_RANKS = [
  { level: 1, name: "Manantial", emoji: "💧" },
  { level: 2, name: "Arroyo", emoji: "🌱" },
  { level: 3, name: "Río", emoji: "🏞️" },
  { level: 4, name: "Cascada", emoji: "🌈" },
  { level: 5, name: "Océano", emoji: "🌊" },
];
export const practiceRank = (level) => PRACTICE_RANKS[Math.max(1, Math.min(5, level || 1)) - 1];

export const BADGES = {
  "primer-paso": { emoji: "👣", name: "Primer paso", desc: "Resolviste tu primer ejercicio" },
  curioso: { emoji: "🔎", name: "Curioso", desc: "Honti notó tu primera pregunta curiosa" },
  "sin-pistas": { emoji: "🧠", name: "Sin pistas", desc: "10 ejercicios sin usar pistas" },
  racha5: { emoji: "🔥", name: "En racha", desc: "5 ejercicios seguidos al primer intento" },
  "rango-rio": { emoji: "🏞️", name: "Llegaste a Río", desc: "Rango 3 en la práctica a la medida" },
  "7-pasos": { emoji: "🪜", name: "Los 7 pasos", desc: "Completaste las misiones de los 7 pasos" },
  ...Object.fromEntries(ROUTE.map((m) => [`mision-${m.id}`, { emoji: m.emoji, name: `Misión ${m.num}`, desc: `Completaste: ${m.title}` }])),
};

export function defaultState() {
  return { v: 1, xp: 0, solvedCount: 0, streak: 0, noHint: 0, missions: {}, ai: null, badges: [] };
}

export const S = { state: defaultState(), codigo: null, grupo: "", curiosidad: 0, curHoy: 0, curTope: 50, demo: false, teacherView: false };

export const totalXp = () => (Number(S.state.xp) || 0) + (Number(S.curiosidad) || 0);
export const mState = (id) => (S.state.missions[id] ??= { solved: 0, done: false, read: false, practiced: 0 });
export const missionDone = (id) => !!S.state.missions[id]?.done;
export const missionsDoneCount = () => ROUTE.filter((m) => missionDone(m.id)).length;
// Una misión se abre cuando la anterior está hecha (la docente puede abrirlas todas).
export const missionOpen = (id) => {
  if (S.teacherView) return true;
  const i = ROUTE.findIndex((m) => m.id === id);
  // Abierta si es la primera, si la anterior está hecha, o si ya avanzó más allá
  // (así una misión nueva en medio de la ruta no bloquea a quien ya iba adelante).
  return i === 0 || (i > 0 && missionDone(ROUTE[i - 1].id)) || ROUTE.slice(i).some((m) => missionDone(m.id));
};

let saveTimer = null;
let pending = [];
export function save(log) {
  if (log) pending.push({ ...log, t: Date.now() });
  clearTimeout(saveTimer);
  saveTimer = setTimeout(flush, 1500);
  document.dispatchEvent(new CustomEvent("state-changed"));
}
export async function flush() {
  clearTimeout(saveTimer);
  if (S.teacherView || !S.codigo) { pending = []; return; }
  const logs = pending;
  pending = [];
  try { await call("save", { state: S.state, logs }); }
  catch (e) { pending = logs.concat(pending); console.warn("No se pudo guardar", e); }
}

export function award(id) {
  const st = S.state;
  if (st.badges.includes(id) || !BADGES[id]) return false;
  st.badges.push(id);
  const b = BADGES[id];
  toast(`${b.emoji} ¡Nueva medalla: ${b.name}!`, "win", 5000);
  return true;
}

function common(firstTry, usedHint) {
  const st = S.state;
  st.solvedCount += 1;
  st.streak = firstTry ? st.streak + 1 : 0;
  if (!usedHint) st.noHint += 1;
  award("primer-paso");
  if (st.streak >= 5) award("racha5");
  if (st.noHint >= 10) award("sin-pistas");
}

// Ejercicio de misión resuelto. Solo los primeros MISSION_GOAL de cada misión dan puntos; después es práctica libre.
export function markMissionSolved(mission, ex, { firstTry, usedHint }) {
  const ms = mState(mission.id);
  let gain = 0;
  let finished = false;
  if (!ms.done) {
    gain = XP_BY_TYPE[ex.type] + (firstTry && !usedHint ? FIRST_TRY_BONUS : 0);
    S.state.xp += gain;
    ms.solved += 1;
    if (ms.solved >= CFG.MISSION_GOAL) {
      ms.done = true;
      finished = true;
      award(`mision-${mission.id}`);
      if ([5, 6, 7, 8].every((i) => missionDone(i))) award("7-pasos");
    }
  } else {
    ms.practiced = (Number(ms.practiced) || 0) + 1;
  }
  common(firstTry, usedHint);
  save({ mision: mission.id, tipo: ex.type, correcto: true, pista: usedHint, xp: gain, modo: ms.done && !finished ? "libre" : "mision" });
  return { gain, finished };
}

// Misiones con pantalla propia (simulador, IA humana): suman puntos y se completan cuando cumplen su meta.
export function customProgress(mission, gain, finish, log) {
  const ms = mState(mission.id);
  let finished = false;
  if (gain > 0) S.state.xp += gain;
  if (finish && !ms.done) {
    ms.done = true;
    finished = true;
    award(`mision-${mission.id}`);
  }
  save({ mision: mission.id, tipo: mission.kind, correcto: true, xp: gain, modo: "mision", ...(log || {}) });
  return { finished };
}

export function markFail(mission, ex) {
  S.state.streak = 0;
  save({ mision: mission.id, tipo: ex.type, correcto: false, xp: 0, modo: "mision" });
}

// ---------- Práctica a la medida (igual que 9°) ----------
export function aiState() {
  const st = S.state;
  st.ai ??= { level: 1, ok: 0, no: 0, day: "", todayEx: 0, todayXp: 0, done: 0 };
  const a = st.ai;
  if (a.day !== today()) { a.day = today(); a.todayEx = 0; a.todayXp = 0; }
  return a;
}

// 3 aciertos seguidos sin pista suben un nivel; 3 fallos lo bajan. Más difícil, más puntos (con tope diario).
export function aiResult(mission, ex, { ok, usedHint }) {
  const a = aiState();
  let gain = 0;
  let moved = 0;
  if (ok) {
    a.done += 1;
    a.todayEx += 1;
    gain = Math.max(0, Math.min(CFG.AI_XP[a.level - 1], CFG.AI_DAILY_XP - a.todayXp));
    a.todayXp += gain;
    S.state.xp += gain;
    a.no = 0;
    a.ok = usedHint ? 0 : a.ok + 1;
    if (a.ok >= 3 && a.level < 5) { a.level += 1; a.ok = 0; moved = 1; }
    common(true, usedHint);
  } else {
    a.no += 1;
    a.ok = 0;
    if (a.no >= 3 && a.level > 1) { a.level -= 1; a.no = 0; moved = -1; }
  }
  if (a.level >= 3) award("rango-rio");
  save({ mision: mission.id, tipo: ex.type, correcto: ok, pista: usedHint, xp: gain, modo: "medida", origen: ex.origen || "banco", nivel: a.level });
  return { gain, moved, level: a.level };
}
export const aiDailyLeft = () => { const a = aiState(); return { ex: CFG.AI_DAILY_EX - a.todayEx, xp: CFG.AI_DAILY_XP - a.todayXp }; };
