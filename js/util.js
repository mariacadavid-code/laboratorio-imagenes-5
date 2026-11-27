// Utilidades compartidas (tomadas del micrositio de 9°): DOM, avisos, ventanas y azar.

export const CFG = window.APP_CONFIG;

export function h(tag, attrs, ...children) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k.startsWith("on") && typeof v === "function") e.addEventListener(k.slice(2), v);
    else if (k === "class") e.className = v;
    else if (k === "html") e.innerHTML = v;
    else if (k === "style" && typeof v === "object") Object.assign(e.style, v);
    else e.setAttribute(k, v === true ? "" : v);
  }
  for (const c of children.flat(Infinity)) {
    if (c == null || c === false) continue;
    e.append(c.nodeType ? c : document.createTextNode(String(c)));
  }
  return e;
}

// replaceChildren convierte null en el texto "null": se filtran los vacíos.
export const put = (el, ...nodes) => el.replaceChildren(...nodes.flat(Infinity).filter((n) => n != null && n !== false));

export function toast(msg, kind = "info", ms = 3500) {
  const root = document.getElementById("toasts");
  const t = h("div", { class: `toast ${kind}` }, msg);
  root.append(t);
  setTimeout(() => t.classList.add("out"), ms);
  setTimeout(() => t.remove(), ms + 400);
}

export function modal({ title, body, actions = [], dismissable = true }) {
  const root = document.getElementById("modal-root");
  const before = document.activeElement;
  const close = () => { wrap.remove(); document.removeEventListener("keydown", onKey); before?.focus?.(); };
  const onKey = (e) => { if (e.key === "Escape" && dismissable) close(); };
  const box = h("div", { class: "modal", role: "dialog", "aria-modal": "true", "aria-label": title || "Aviso", tabindex: "-1" },
    title && h("h2", {}, title),
    h("div", { class: "modal-body" }, body),
    h("div", { class: "modal-actions" },
      actions.map((a) => h("button", { class: `btn ${a.kind || ""}`, type: "button", onclick: () => { if (a.onclick?.() !== false) close(); } }, a.label))));
  const wrap = h("div", { class: "modal-wrap" }, box);
  if (dismissable) wrap.addEventListener("click", (e) => { if (e.target === wrap) close(); });
  document.addEventListener("keydown", onKey);
  root.append(wrap);
  (box.querySelector("button") || box).focus();
  return { close, el: wrap };
}

export function rng(seed = Math.floor(Math.random() * 2 ** 32)) {
  let a = seed >>> 0;
  const next = () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const shuffle = (arr) => {
    const b = [...arr];
    for (let i = b.length - 1; i > 0; i--) {
      const j = Math.floor(next() * (i + 1));
      [b[i], b[j]] = [b[j], b[i]];
    }
    return b;
  };
  return {
    next,
    int: (min, max) => min + Math.floor(next() * (max - min + 1)),
    pick: (arr) => arr[Math.floor(next() * arr.length)],
    shuffle,
    sample: (arr, n) => shuffle(arr).slice(0, n),
  };
}

export const today = () => new Date().toLocaleDateString("sv-SE", { timeZone: "America/Bogota" });
export const fmtN = (n) => Number(n || 0).toLocaleString("es-CO");
export const norm = (s) => String(s ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();
