// Las misiones del Laboratorio de imágenes 5°. Cada misión tiene:
//  - una ficha corta (tarjetas de una o dos frases, con ícono y botón Escuchar),
//  - generadores de ejercicios: cada vez que se piden dan una práctica nueva (orden y opciones al azar).
// Tipos de ejercicio: choice (elegir), order (ordenar), match (emparejar), fill (completar con listas), fix (arreglar el prompt).
import { STEPS, stepLabel, EJEMPLOS, ANIMAL_IDS, parts, frase, promptCompleto, animalsWith, VAGO, DEFINICIONES } from "./ejemplos.js";

// ---------- Ayudas para armar ejercicios ----------
function choice(r, q, correct, wrongs, hints, extra = {}) {
  const options = r.shuffle([correct, ...wrongs]);
  return { type: "choice", q, options, answer: options.indexOf(correct), hints, ...extra };
}
const nItems = (lvl, base = 3) => Math.min(base + Math.floor(((lvl || 1) - 1) / 2), base + 2);

// ---------- Contenido de conocimiento ----------
export const EVENTOS = [
  { y: 1950, t: "Alan Turing pregunta: ¿pueden pensar las máquinas?", icon: "🤔" },
  { y: 1956, t: "Unos científicos empiezan a usar el nombre «inteligencia artificial».", icon: "🏷️" },
  { y: 1966, t: "Nace ELIZA, uno de los primeros programas para conversar con una computadora.", icon: "💬" },
  { y: 1997, t: "La computadora Deep Blue, de IBM, le gana al campeón mundial de ajedrez.", icon: "♟️" },
  { y: 2011, t: "Llega Siri, el asistente de voz de Apple.", icon: "🎙️" },
  { y: 2016, t: "AlphaGo, de Google DeepMind, le gana a un campeón del juego Go.", icon: "⚫" },
  { y: 2021, t: "DALL·E, de OpenAI, crea imágenes a partir de palabras.", icon: "🖼️" },
  { y: 2022, t: "Llega ChatGPT, de OpenAI, y mucha gente empieza a conversar con una IA.", icon: "🗨️" },
  { y: 2023, t: "Google presenta Gemini.", icon: "✨" },
];

export const EMPRESAS = [
  ["Google", "Gemini"],
  ["OpenAI", "ChatGPT"],
  ["Anthropic", "Claude"],
  ["Microsoft", "Copilot"],
  ["Meta", "Meta AI"],
  ["Apple", "Siri"],
  ["Amazon", "Alexa"],
  ["IBM", "Deep Blue"],
];

const USA_IA = [
  ["El traductor del celular", "Sí usa IA"],
  ["El asistente que te responde con voz", "Sí usa IA"],
  ["La app que te recomienda videos", "Sí usa IA"],
  ["El programa que crea imágenes con palabras", "Sí usa IA"],
  ["Un lápiz", "No usa IA"],
  ["Una linterna", "No usa IA"],
  ["Una regla", "No usa IA"],
  ["Una bicicleta", "No usa IA"],
];

// ---------- Generadores por tema ----------
const G = {};

// M1 · ¿Qué es la IA?
G.ia = [
  (r) => choice(r, "¿Qué es la IA?", "Un programa que aprendió mirando muchísimos ejemplos.",
    ["Una persona escondida dentro del computador.", "Un robot que siente igual que nosotros."],
    ["Piensa en cómo aprende: con ejemplos.", "La IA es un programa, no una persona."]),
  (r) => choice(r, "¿La IA se puede equivocar?", "Sí. Por eso yo reviso lo que hace.",
    ["No, nunca se equivoca.", "Solo se equivoca cuando está cansada."],
    ["La IA no se cansa, pero sí se equivoca.", "Por eso es importante revisar."]),
  (r) => choice(r, "¿Qué significa IA?", "Inteligencia artificial.", ["Idea animal.", "Imagen automática."],
    ["La I es de inteligencia.", "La A es de artificial: hecha por personas."]),
  (r) => choice(r, "¿Quién decide si lo que hizo la IA está bien?", "Yo, con ayuda de mi profe.",
    ["Nadie, todo lo que hace está bien.", "La misma IA, siempre."],
    ["La IA es una herramienta. ¿Quién la usa?", "Tú revisas, y tu profe te ayuda."]),
  (r) => choice(r, "¿Qué hace una IA de imágenes?", "Crea imágenes a partir de las palabras que le escribes.",
    ["Toma fotos con la cámara del colegio.", "Busca fotos guardadas en tu celular."],
    ["Piensa en lo que le das: palabras.", "Con tus palabras, ella crea una imagen nueva."]),
  (r, lvl) => ({
    type: "match", q: "¿Cuáles usan IA? Empareja cada cosa.",
    pairs: r.shuffle([...r.sample(USA_IA.slice(0, 4), 2), ...r.sample(USA_IA.slice(4), nItems(lvl, 4) - 2)]),
    hints: ["La IA está en programas que aprenden con ejemplos.", "Un objeto sin programa, como un lápiz, no usa IA."],
  }),
  (r) => ({
    type: "fill", q: "Completa la frase.",
    parts: ["La IA aprendió mirando muchísimos ", { opts: r.shuffle(["ejemplos", "zapatos", "relojes"]), a: "ejemplos" }, "."],
    hints: ["¿Con qué aprendemos nosotros también?", "Aprendió viendo muchos casos parecidos."],
  }),
  (r) => ({
    type: "fill", q: "Completa la frase.",
    parts: ["La IA puede ", { opts: r.shuffle(["equivocarse", "volar", "comer"]), a: "equivocarse" }, ", por eso reviso lo que hace."],
    hints: ["Lee el final: \"por eso reviso\".", "Revisamos porque a veces sale mal."],
  }),
];

// M2 · Historia de la IA
G.historia = [
  (r, lvl) => {
    const ev = r.sample(EVENTOS, nItems(lvl, 3)).sort((a, b) => a.y - b.y);
    return { type: "order", q: "Ordena del más antiguo al más nuevo.", items: ev.map((e) => `${e.icon} ${e.t}`),
      hints: ["Primero pasó lo más antiguo, cuando no había celulares.", "Los celulares y los chats llegaron al final."] };
  },
  (r, lvl) => ({
    type: "match", q: "Empareja cada año con lo que pasó.",
    pairs: r.sample(EVENTOS, nItems(lvl, 3)).map((e) => [String(e.y), `${e.icon} ${e.t}`]),
    hints: ["Busca primero el año más antiguo.", "ChatGPT y Gemini son de los años más nuevos."],
  }),
  (r) => {
    const e = r.pick(EVENTOS);
    const wrong = r.sample(EVENTOS.filter((x) => x !== e), 2).map((x) => String(x.y));
    return choice(r, `¿En qué año pasó esto? ${e.icon} ${e.t}`, String(e.y), wrong,
      ["Piensa si había celulares en esa época.", "Mira la ficha de la línea del tiempo."]);
  },
  (r) => choice(r, "¿Quién preguntó si las máquinas pueden pensar?", "Alan Turing", ["Deep Blue", "Siri"],
    ["Fue una persona, no una máquina.", "Pasó en 1950."]),
  (r) => ({
    type: "fill", q: "Completa la frase.",
    parts: ["En 1997, la computadora Deep Blue le ganó al campeón mundial de ", { opts: r.shuffle(["ajedrez", "fútbol", "natación"]), a: "ajedrez" }, "."],
    hints: ["Es un juego de mesa.", "Tiene reyes, reinas y caballos."],
  }),
];

// M3 · Empresas e IAs
G.empresas = [
  (r, lvl) => ({
    type: "match", q: "Empareja cada empresa con su IA.",
    pairs: r.sample(EMPRESAS, nItems(lvl, 3)),
    hints: ["Gemini es la IA que usamos en el colegio.", "Siri vive en los celulares de Apple."],
  }),
  (r) => {
    const [e, ia] = r.pick(EMPRESAS);
    const wrong = r.sample(EMPRESAS.filter((x) => x[0] !== e), 2).map((x) => x[0]);
    return choice(r, `¿Qué empresa creó ${ia}?`, e, wrong, ["Mira la ficha de empresas.", "Cada IA tiene una empresa detrás."]);
  },
  (r) => choice(r, "¿Con qué IA vamos a crear la imagen de nuestro animal?", "Gemini, de Google", ["Deep Blue, de IBM", "Alexa, de Amazon"],
    ["Es la IA que el colegio deja usar con tu cuenta.", "Su nombre empieza por G."]),
  (r) => choice(r, "¿Quién crea una IA?", "Personas que trabajan en empresas.", ["La IA nace sola en internet.", "Los animales del bosque."],
    ["Detrás de cada IA hay gente.", "Mira la ficha: empresas."]),
  (r) => {
    const [e, ia] = r.pick(EMPRESAS);
    const wrong = r.sample(EMPRESAS.filter((x) => x[0] !== e), 2).map((x) => x[1]);
    return { type: "fill", q: "Completa la frase.", parts: [`La empresa ${e} creó `, { opts: r.shuffle([ia, ...wrong]), a: ia }, "."],
      hints: ["Mira la ficha de empresas.", "Busca la pareja de " + e + "."] };
  },
];

// M4 · ¿Qué es un prompt?
G.prompt = [
  (r) => choice(r, "¿Qué es un prompt?", "El mensaje que le escribimos a la IA para pedirle algo.",
    ["Un dibujo que hace la IA.", "Un botón del teclado."], ["Lo escribes tú.", "Es un mensaje."]),
  (r) => choice(r, "¿Qué es prompting?", "Escribir mensajes claros para que la IA nos entienda.",
    ["Copiar imágenes de internet.", "Apagar el computador cuando termino."], ["Tiene que ver con escribir.", "La palabra clave es: claros."]),
  (r) => ({
    type: "fill", q: "Completa la definición para tu cuaderno.",
    parts: ["Prompt: el ", { opts: r.shuffle(["mensaje", "dibujo", "juego"]), a: "mensaje" }, " que le escribimos a la IA para pedirle algo."],
    hints: ["Es algo que se escribe.", "Mira la ficha: la definición está ahí."],
  }),
  (r) => ({
    type: "fill", q: "Completa la definición para tu cuaderno.",
    parts: ["Prompting: escribir mensajes ", { opts: r.shuffle(["claros", "confusos", "secretos"]), a: "claros" }, " para que la IA nos entienda."],
    hints: ["¿Cómo deben ser los mensajes para que nos entiendan?", "Lo contrario de confusos."],
  }),
  (r, lvl) => {
    const k = Math.min(7, nItems(lvl, 4) + ((lvl || 1) >= 5 ? 1 : 0));
    const start = r.int(0, 7 - k);
    return { type: "order", q: "Ordena las preguntas de los 7 pasos.", items: STEPS.slice(start, start + k).map((s) => `${s.icon} ${s.q}`),
      hints: ["Primero se dice QUIÉN es, al final lo que NO quiero.", "QUIÉN → DÓNDE → CÓMO → COLOR → QUÉ HACE → CÓMO LA QUIERO → QUÉ NO."] };
  },
  (r) => {
    const id = r.pick(animalsWith(["donde", "como", "hace"]));
    const a = EJEMPLOS[id];
    return choice(r, "¿Cuál prompt le ayuda más a la IA?", promptCompleto(id, ["quien", "donde", "como", "hace"]),
      [`Haz ${a.art} ${a.nombre}.`, "Haz un animal bonito."],
      ["Busca el que tiene más detalles.", "Cuantos más pasos tenga, mejor entiende la IA."]);
  },
  (r) => choice(r, "Si el prompt tiene pocos datos, ¿qué hace la IA?", "Adivina lo que falta, y puede salir algo distinto.",
    ["Te llama por teléfono para preguntarte.", "Se apaga sola."], ["La IA no te puede preguntar.", "Si no le dices, ella se lo inventa."]),
];

// M5 a M8 · Los 7 pasos. Ejercicios hechos con las frases de los animales de ejemplo.
const STARTS_WRONG = {
  quien: ["Vive en", "Quiero"],
  donde: ["Quiero", "No debe tener"],
  como: ["Vive en", "Está"],
  color: ["Vive en", "Quiero"],
  hace: ["Vive en", "No debe tener"],
  estilo: ["Vive en", "Está"],
  no: ["Vive en", "Quiero"],
};
const stepOf = (key) => STEPS.find((s) => s.key === key);

function stepGens(keys) {
  const known = STEPS.filter((s) => s.n <= Math.max(...keys.map((k) => stepOf(k).n))).map((s) => s.key);
  return [
    // ¿De qué paso es esta frase? (emparejar)
    (r, lvl) => {
      const n = nItems(lvl, keys.length > 1 ? 3 : 2);
      const pool = [];
      const add = (k) => {
        for (const id of r.shuffle(animalsWith([k]))) {
          const f = frase(id, k);
          if (!pool.some((p) => p[0] === f)) { pool.push([f, stepLabel(stepOf(k))]); return true; }
        }
        return false;
      };
      keys.forEach(add); // siempre salen los pasos de esta misión
      const others = known.filter((k) => !keys.includes(k));
      if (keys.length === 1 && others.length) add(r.pick(others));
      for (let tries = 0; pool.length < n && tries < 30; tries++) add(r.pick(lvl >= 3 || keys.length === 1 ? known : keys));
      r.shuffle(pool).forEach((p, i) => (pool[i] = p));
      return { type: "match", q: "¿A qué paso pertenece cada frase?", pairs: pool, right: [...new Set(pool.map((p) => p[1]))],
        hints: ["Lee cómo empieza cada frase.", "\"Vive en\" es DÓNDE · \"Está\" es QUÉ HACE · \"Quiero\" es CÓMO LA QUIERO · \"No debe\" es QUÉ NO."] };
    },
    // ¿Qué frase responde a este paso? (elegir)
    (r) => {
      const k = r.pick(keys);
      const id = r.pick(animalsWith([k]));
      const others = r.sample(known.filter((x) => x !== k && parts(id, x)), 2);
      while (others.length < 2) others.push(r.pick(STEPS.filter((s) => s.key !== k && parts(id, s.key) && !others.includes(s.key))).key);
      return choice(r, `${stepOf(k).icon} Paso ${stepOf(k).n} · ${stepOf(k).q} Elige la frase que responde.`, frase(id, k), others.map((x) => frase(id, x)),
        [stepOf(k).tip, "Fíjate en la primera palabra de cada frase."], { animal: id });
    },
    // Completa el inicio de la frase (completar con lista)
    (r) => {
      const k = r.pick(keys);
      const id = r.pick(animalsWith([k]));
      const [ini, rest] = parts(id, k);
      return { type: "fill", q: `${EJEMPLOS[id].emoji} Completa la frase del paso ${stepOf(k).n} (${stepOf(k).q}).`, animal: id,
        parts: [{ opts: r.shuffle([ini, ...STARTS_WRONG[k]]), a: ini }, " " + rest],
        hints: [stepOf(k).tip, "Lee la frase completa en voz baja con cada opción."] };
    },
    // Ordena las frases de un prompt
    (r, lvl) => {
      const id = r.pick(animalsWith(known));
      const n = Math.min(known.length, nItems(lvl, 3) + 1);
      const use = known.length <= 2 ? known : ["quien", ...known.slice(1).slice(-(n - 1))];
      return { type: "order", q: `${EJEMPLOS[id].emoji} Ordena el prompt según los pasos.`, animal: id, items: use.map((k) => frase(id, k)),
        hints: ["El paso 1 siempre va primero: \"Mi animal es…\".", "Sigue el orden: QUIÉN, DÓNDE, CÓMO, COLOR, QUÉ HACE, CÓMO LA QUIERO, QUÉ NO."] };
    },
    // ¿Qué paso le falta? (arreglar)
    (r) => {
      const k = r.pick(keys);
      const id = r.pick(animalsWith(known));
      const shown = known.filter((x) => x !== k);
      // Las otras opciones son pasos que SÍ están en el prompt: así hay una sola respuesta.
      const wrong = r.sample(STEPS.filter((s) => shown.includes(s.key)), 2);
      return choice(r, "A este prompt le falta un paso. ¿Cuál?", stepLabel(stepOf(k)), wrong.map(stepLabel),
        ["Revisa los pasos uno por uno.", "Busca la pregunta que el prompt no responde."],
        { box: shown.length ? promptCompleto(id, shown) : "(vacío)", animal: id });
    },
  ];
}
G.pasos12 = stepGens(["quien", "donde"]);
G.pasos34 = stepGens(["como", "color"]);
G.pasos56 = [
  ...stepGens(["hace", "estilo"]),
  (r) => ({
    type: "fill", q: "🖼️ Completa la frase del paso 6 (¿CÓMO quiero la imagen?).",
    parts: ["Quiero ", { opts: r.shuffle(["una foto realista", "debajo del agua", "nadando"]), a: "una foto realista" }, ", con luz de día."],
    hints: ["El paso 6 habla del tipo de imagen: foto, dibujo o pintura.", "\"Debajo del agua\" es un lugar y \"nadando\" es lo que hace: no son tipos de imagen."],
  }),
];
G.paso7 = [
  ...stepGens(["no"]),
  (r) => choice(r, "🚫 ¿Qué es buena idea poner en el paso 7?", "No debe tener personas, ni caras, ni letras escritas.",
    ["Quiero muchas personas alrededor.", "Con mi nombre escrito en grande."],
    ["En nuestro laboratorio las imágenes van sin personas ni letras.", "El paso 7 dice lo que NO quiero."]),
  (r) => {
    const id = r.pick(["oso", "danta", "manati"]);
    return choice(r, `${EJEMPLOS[id].emoji} La IA le puso cuernos a tu ${EJEMPLOS[id].nombre}. ¿Qué agregas al prompt?`, "No debe tener cuernos.",
      ["Quiero cuernos grandes.", "Está caminando."], ["Hay que decirle lo que NO quieres.", "Usa el paso 7."]);
  },
];

// M9 · Prompt malo vs bueno
// Una frase que seguro NO sirve para ese animal (para que haya una sola respuesta buena).
const HABITAT = { tortuga: "amazonia", delfin: "amazonia", oso: "andes", danta: "andes", aguila: "selva", manati: "costa", pezsierra: "costa" };
const cap = (t) => t[0].toUpperCase() + t.slice(1);
function wrongFor(r, id, k) {
  if (k === "estilo") return "Quiero algo.";
  if (k === "hace") return id === "aguila" ? "Está nadando en el fondo del mar." : "Está volando entre las nubes.";
  const pool = ANIMAL_IDS.filter((x) => x !== id && parts(x, k) &&
    (k !== "donde" || HABITAT[x] !== HABITAT[id]) &&
    (k !== "color" || parts(x, k)[0] !== parts(id, k)[0])); // piel, pelo o plumas distintos
  return frase(r.pick(pool), k);
}
G.arreglar = [
  // Arregla cada parte del prompt
  (r, lvl) => {
    const keys = r.sample(["donde", "como", "color", "hace", "estilo"], Math.min(nItems(lvl, 2), 4));
    const id = r.pick(animalsWith(keys));
    const order = STEPS.map((s) => s.key).filter((k) => keys.includes(k));
    const a = EJEMPLOS[id];
    const p = [{ label: stepLabel(STEPS[0]), opts: r.shuffle([`Mi animal es ${a.art} ${a.nombre}.`, "Haz un animal.", "Algo bonito."]), a: `Mi animal es ${a.art} ${a.nombre}.` }];
    for (const k of order) {
      const good = frase(id, k);
      p.push(" ", { label: stepLabel(stepOf(k)), opts: r.shuffle([good, cap(VAGO[k]), wrongFor(r, id, k)]), a: good });
    }
    return { type: "fix", q: `${a.emoji} Arregla el prompt de ${a.art} ${a.nombre}: elige la mejor frase en cada lista.`, animal: id,
      bad: "Haz un animal bonito, en un lugar, haciendo algo, como sea.", parts: p,
      hints: ["Descarta las frases vagas, como \"bonito\" o \"como sea\".", `Cuidado: algunas frases son de otro animal. ¿Son de ${a.art} ${a.nombre}?`] };
  },
  // ¿Cuál es mejor?
  (r) => {
    const id = r.pick(animalsWith(["donde", "como", "hace", "estilo"]));
    const a = EJEMPLOS[id];
    return choice(r, "¿Cuál prompt es mejor?", promptCompleto(id, ["quien", "donde", "como", "hace", "estilo"]),
      [`Haz ${a.art} ${a.nombre} bonito.`, `Mi animal es ${a.art} ${a.nombre}. Está haciendo algo, como sea.`],
      ["El mejor responde más pasos.", "Las palabras \"bonito\" o \"como sea\" no le dicen nada a la IA."]);
  },
  // ¿Qué parte hay que quitar?
  (r) => {
    const id = r.pick(animalsWith(["donde", "hace"]));
    const bad = r.pick(["Al lado está mi amigo con su cara bien clara.", "Escribe mi nombre completo encima.", "Que se vea mi profe al lado."]);
    return choice(r, "Hay que quitar una frase de este prompt. ¿Cuál?", bad, [frase(id, "donde"), frase(id, "hace")],
      ["En el laboratorio las imágenes van sin personas, sin caras y sin nombres.", "Busca la frase que habla de personas o de nombres."],
      { box: [frase(id, "quien"), frase(id, "donde"), bad, frase(id, "hace")].join(" "), animal: id });
  },
  // ¿Qué paso le falta? (entre los 7)
  (r) => {
    const id = r.pick(animalsWith(STEPS.map((s) => s.key)));
    const k = r.pick(STEPS.slice(1)).key;
    const shown = STEPS.map((s) => s.key).filter((x) => x !== k);
    const wrong = r.sample(STEPS.filter((s) => s.key !== k), 2);
    return choice(r, "A este prompt le falta un paso. ¿Cuál?", stepLabel(stepOf(k)), wrong.map(stepLabel),
      ["Revisa los 7 pasos uno por uno.", "Busca la pregunta que el prompt no responde."], { box: promptCompleto(id, shown), animal: id });
  },
];

// M10 · IA con sentido humano
G.humano = [
  (r) => choice(r, "Quieren pedirle a la IA una imagen de un compañero de clase. ¿Qué hacen?", "No la piden: no hacemos imágenes de personas reales.",
    ["La piden con su nombre completo.", "La piden y la comparten sin preguntarle."], ["Piensa cómo se sentiría tu compañero.", "Las caras y los nombres de las personas se cuidan."]),
  (r) => choice(r, "La IA dibujó tu animal con un color que no tiene. ¿Qué haces?", "Comparo con la foto real y mejoro mi prompt.",
    ["Digo que así es en la realidad.", "Borro todo y no lo vuelvo a intentar."], ["La IA se puede equivocar.", "La foto real te dice la verdad."]),
  (r) => choice(r, "Terminaste tu cromo con ayuda de la IA. ¿Qué escribes?", "Usé IA para crear la imagen.",
    ["No digo nada.", "Digo que yo la pinté a mano."], ["Decir la verdad es parte del trabajo.", "En el cromo hay una casilla: \"Usé IA para…\"."]),
  (r) => choice(r, "La IA te muestra algo que te hace sentir incómodo. ¿Qué haces?", "Cierro la página y le aviso a un adulto.",
    ["Lo comparto con todos.", "Sigo mirando en secreto."], ["Tu bienestar es primero.", "Un adulto te puede ayudar."]),
  (r) => choice(r, "¿Para qué sirve contar la amenaza de tu animal?", "Para que la gente lo conozca y lo cuide.",
    ["Para asustar a mis compañeros.", "Para nada."], ["Piensa en el animal.", "Conocer ayuda a cuidar."]),
  (r) => choice(r, "¿Qué datos NO le escribes a una IA?", "Mi nombre completo, mi dirección o mi teléfono.",
    ["El nombre de mi animal.", "El color del pelo de mi animal."], ["Son datos tuyos, privados.", "Los datos del animal sí se pueden escribir."]),
  (r) => ({
    type: "fill", q: "Completa la frase.",
    parts: ["La IA es una ", { opts: r.shuffle(["herramienta", "persona", "mascota"]), a: "herramienta" }, "; las ideas son mías."],
    hints: ["Como un lápiz o unas tijeras.", "Sirve para hacer algo, pero no piensa por ti."],
  }),
];

// ---------- Las misiones ----------
const card = (icon, text, extra) => ({ icon, text, ...extra });

export const MISSIONS = [
  {
    id: 1, emoji: "🤖", title: "¿Qué es la IA?", gen: "ia",
    tema: "qué es la inteligencia artificial, ejemplos de la vida diaria, que puede equivocarse y que la IA de imágenes crea con palabras",
    ficha: [
      card("🤖", "La IA (inteligencia artificial) es un programa de computador que aprendió mirando muchísimos ejemplos."),
      card("📱", "La usas más de lo que crees: el traductor, el asistente que te responde con voz, la app que te recomienda videos."),
      card("🖼️", "Hay IA que escribe textos y otra que crea imágenes con las palabras que le escribes."),
      card("🔍", "La IA no piensa ni siente como una persona. Se puede equivocar. Por eso tú revisas lo que hace."),
    ],
  },
  {
    id: 2, emoji: "📜", title: "Historia de la IA", gen: "historia",
    tema: "línea del tiempo de la IA: Turing 1950, el nombre en 1956, ELIZA 1966, Deep Blue 1997, Siri 2011, AlphaGo 2016, DALL·E 2021, ChatGPT 2022, Gemini 2023",
    ficha: EVENTOS.map((e) => card(e.icon, e.t, { year: e.y })),
    timeline: true,
  },
  {
    id: 3, emoji: "🏢", title: "Empresas e IAs", gen: "empresas",
    tema: "empresas que crean IA y el nombre de su IA: Google Gemini, OpenAI ChatGPT, Anthropic Claude, Microsoft Copilot, Meta Meta AI, Apple Siri, Amazon Alexa, IBM Deep Blue",
    ficha: [
      card("👩‍💻", "Detrás de cada IA hay una empresa, con personas que la crean y la mejoran."),
      card("🏷️", "Cada IA tiene su nombre, como una mascota."),
      ...EMPRESAS.map(([e, ia]) => card("🏢", `${e} creó ${ia}.`, { pair: [e, ia] })),
      card("🏫", "En el colegio usamos Gemini, de Google, con la cuenta del colegio."),
    ],
  },
  {
    id: 16, emoji: "🧠", title: "Entrena a la IA", kind: "entrena",
    tema: "cómo aprenden las IA: mirando muchas fotos con su nombre",
    ficha: [
      card("📸", "Antes de entender prompts, las IA tuvieron que aprender mirando muchísimas fotos con su nombre."),
      card("🧑‍🏫", "Tú vas a ser quien enseña: le muestras fotos y le dices si es o no es tu animal."),
      card("🤖", "Después la IA mira fotos nuevas y decide sola. ¿Aprendió bien o se confundió?"),
    ],
  },
  {
    id: 4, emoji: "💬", title: "¿Qué es un prompt?", gen: "prompt",
    tema: "qué es un prompt, qué es prompting, que la IA adivina lo que falta y los 7 pasos de un buen prompt",
    ficha: [
      card("📓", DEFINICIONES.prompt, { copy: true }),
      card("📓", DEFINICIONES.prompting, { copy: true }),
      card("⚙️", "¿Cómo funciona? La IA lee tus palabras y dibuja lo que entiende. Si faltan datos, ella adivina."),
      card("😕", "Prompt corto: \"Haz un oso.\" La IA no sabe qué oso, dónde está ni cómo lo quieres."),
      card("😃", "Prompt claro: " + promptCompleto("oso"), { example: true }),
      card("🪜", "Un buen prompt responde 7 preguntas, en orden: " + STEPS.map((s) => s.q).join(" ")),
    ],
  },
  {
    id: 5, emoji: "🐾", title: "Pasos 1 y 2: QUIÉN y DÓNDE", gen: "pasos12", steps: [1, 2],
    tema: "paso 1 ¿QUIÉN es? (Mi animal es un ___) y paso 2 ¿DÓNDE vive?",
    ficha: [
      card("🐾", "Paso 1 · ¿QUIÉN es? Di qué animal es: \"Mi animal es un ___\"."),
      card(EJEMPLOS.tortuga.emoji, "Ejemplo: " + frase("tortuga", "quien"), { example: true }),
      card("🏞️", "Paso 2 · ¿DÓNDE vive? Cuenta el lugar: río, selva, páramo, mar…"),
      card(EJEMPLOS.oso.emoji, "Ejemplo: " + frase("oso", "donde"), { example: true }),
    ],
  },
  {
    id: 6, emoji: "🎨", title: "Pasos 3 y 4: CÓMO es y DE QUÉ COLOR", gen: "pasos34", steps: [3, 4],
    tema: "paso 3 ¿CÓMO es? (tamaño y forma) y paso 4 ¿DE QUÉ COLOR?",
    ficha: [
      card("📏", "Paso 3 · ¿CÓMO es? Describe su tamaño y su forma: patas, cola, pico, aletas…"),
      card(EJEMPLOS.aguila.emoji, "Ejemplo: " + frase("aguila", "como"), { example: true }),
      card("🎨", "Paso 4 · ¿DE QUÉ COLOR? Di los colores de su piel, su pelo o sus plumas."),
      card(EJEMPLOS.delfin.emoji, "Ejemplo: " + frase("delfin", "color"), { example: true }),
    ],
  },
  {
    id: 7, emoji: "🖼️", title: "Pasos 5 y 6: QUÉ HACE y CÓMO LA QUIERO", gen: "pasos56", steps: [5, 6],
    tema: "paso 5 ¿QUÉ está haciendo? y paso 6 ¿CÓMO quiero la imagen? (foto, dibujo, pintura, luz, cerca o lejos)",
    ficha: [
      card("🏃", "Paso 5 · ¿QUÉ está haciendo? Nadando, comiendo, volando, descansando…"),
      card(EJEMPLOS.manati.emoji, "Ejemplo: " + frase("manati", "hace"), { example: true }),
      card("🖼️", "Paso 6 · ¿CÓMO quiero la imagen? Foto, dibujo o pintura; con qué luz; de cerca o de lejos."),
      card(EJEMPLOS.pezsierra.emoji, "Ejemplo: " + frase("pezsierra", "estilo"), { example: true }),
    ],
  },
  {
    id: 8, emoji: "🚫", title: "Paso 7: QUÉ NO quiero", gen: "paso7", steps: [7],
    tema: "paso 7 ¿QUÉ NO quiero? (cosas que el animal no tiene, sin personas, sin caras y sin letras)",
    ficha: [
      card("🚫", "Paso 7 · ¿QUÉ NO quiero? Di lo que NO debe salir en la imagen."),
      card(EJEMPLOS.danta.emoji, "Ejemplo: " + frase("danta", "no"), { example: true }),
      card("🙅", "En nuestro laboratorio las imágenes van sin personas, sin caras y sin letras escritas."),
      card("💡", "Si la IA dibuja algo que no va, agrégalo aquí: \"No debe tener…\"."),
    ],
  },
  // Misiones con pantalla propia (kind). Sus id son nuevos para no mezclar el progreso guardado.
  {
    id: 14, emoji: "🎨", title: "La IA de Honti: simulador", kind: "sim",
    tema: "armar un prompt con los 7 pasos y ver cómo la IA adivina lo que falta",
    ficha: [
      card("🎨", "Esta es una IA de mentiras: dibuja tu animal según las fichas que eliges."),
      card("🤔", "Si falta un paso, la IA adivina… ¡y se equivoca! Mira qué inventa."),
      card("🏆", "Logra la imagen perfecta con 3 animales distintos para completar la misión."),
    ],
  },
  {
    id: 15, emoji: "🧑‍🤝‍🧑", title: "IA humana (en parejas)", kind: "pareja",
    tema: "una persona hace de IA y dibuja solo lo que escucha del prompt",
    ficha: [
      card("✏️", "Necesitan una hoja y un lápiz por persona."),
      card("🗣️", "Quien escribe lee el prompt en voz alta. Quien es la IA dibuja SOLO lo que escucha, en 1 minuto."),
      card("🤐", "La IA no puede preguntar nada, igual que una IA de verdad."),
      card("🔄", "Hacen 4 rondas: un prompt corto y uno completo, y luego cambian de papel."),
    ],
  },
  {
    id: 9, emoji: "🛠️", title: "Prompt malo vs. prompt bueno", gen: "arreglar",
    tema: "arreglar un prompt vago usando los 7 pasos, quitar lo que no va (personas, nombres) y encontrar el paso que falta",
    ficha: [
      card("😕", "Prompt malo: \"Haz un animal bonito.\" ¿Qué animal? ¿Dónde? ¿Cómo?"),
      card("🛠️", "Para arreglarlo, revisa los 7 pasos uno por uno y cambia lo vago por datos claros."),
      card("✂️", "Quita lo que no va: personas, caras, nombres o letras."),
      card("😃", "Prompt bueno: " + promptCompleto("oso"), { example: true }),
    ],
  },
  {
    id: 10, emoji: "💛", title: "IA con sentido humano", gen: "humano",
    tema: "usar la IA con sentido humano: decir la verdad (Usé IA para…), no hacer imágenes de personas reales, cuidar los datos personales, revisar y comparar con la foto real, avisar a un adulto",
    ficha: [
      card("🧰", "La IA es una herramienta. Las ideas, las decisiones y el cuidado son tuyos."),
      card("🗣️", "Decimos la verdad: en el cromo escribes \"Usé IA para: ___\"."),
      card("🙅", "No pedimos imágenes de personas reales, y no le damos a la IA nuestro nombre, dirección o teléfono."),
      card("🔍", "Comparamos con la foto real: así mostramos a nuestro animal como es de verdad."),
      card("🛟", "Si algo te hace sentir incómodo, cierra y avísale a un adulto."),
    ],
  },
  { id: 11, emoji: "✍️", title: "Armo el prompt de MI animal", soon: true },
  { id: 12, emoji: "🧪", title: "Laboratorio: creo mi imagen", soon: true },
  { id: 13, emoji: "🃏", title: "Mi cromo", soon: true },
];

// El número que ve el estudiante (M1, M2…) es la posición en la ruta, no el id interno.
MISSIONS.forEach((m, i) => { m.num = i + 1; });
export const ROUTE = MISSIONS.filter((m) => !m.soon);
export const missionById = (id) => MISSIONS.find((m) => m.id === id) || null;
export const nextInRoute = (id) => ROUTE[ROUTE.findIndex((m) => m.id === id) + 1] || null;

// Una práctica nueva de la misión. Evita repetir el mismo tipo de ejercicio seguido.
export function newExercise(mission, r, lvl = 1, lastIdx = -1) {
  const gens = G[mission.gen];
  let i = r.int(0, gens.length - 1);
  if (gens.length > 1 && i === lastIdx) i = (i + 1) % gens.length;
  const ex = gens[i](r, lvl);
  ex.gi = i;
  ex.mission = mission.id;
  return ex;
}
