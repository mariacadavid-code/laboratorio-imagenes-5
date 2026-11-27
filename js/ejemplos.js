// Los 7 pasos del prompt (contenido fijo de la docente) y los animales de ejemplo de cada paso.
//
// IMPORTANTE PARA LA DOCENTE: el oso de anteojos usa el prompt completo que tú diste, palabra por palabra.
// Los otros 6 animales de ejemplo llevan solo datos muy conocidos; están marcados con `revisar: true`
// para que los confirmes. Donde no hay un dato seguro, el campo quedó vacío ("") y no se usa en los ejercicios.
// Aquí NO van los animales de los estudiantes: esos los pone la docente en la hoja, con sus fuentes.

export const DEFINICIONES = {
  prompt: "Prompt: el mensaje que le escribimos a la IA para pedirle algo.",
  prompting: "Prompting: escribir mensajes claros para que la IA nos entienda.",
};

export const STEPS = [
  { n: 1, key: "quien", q: "¿QUIÉN es?", icon: "🐾", tip: "Di qué animal es. Empieza así: \"Mi animal es un ___\".", ej: "tortuga" },
  { n: 2, key: "donde", q: "¿DÓNDE vive?", icon: "🏞️", tip: "Cuenta el lugar donde vive: río, selva, páramo, mar…", ej: "oso" },
  { n: 3, key: "como", q: "¿CÓMO es?", icon: "📏", tip: "Describe su tamaño y su forma: grande, pequeño, patas, cola, pico…", ej: "aguila" },
  { n: 4, key: "color", q: "¿DE QUÉ COLOR?", icon: "🎨", tip: "Di los colores de su piel, su pelo o sus plumas.", ej: "delfin" },
  { n: 5, key: "hace", q: "¿QUÉ está haciendo?", icon: "🏃", tip: "Di qué está haciendo en la imagen: nadando, comiendo, volando…", ej: "manati" },
  { n: 6, key: "estilo", q: "¿CÓMO quiero la imagen?", icon: "🖼️", tip: "Foto, dibujo o pintura; con qué luz; de cerca o de lejos.", ej: "pezsierra" },
  { n: 7, key: "no", q: "¿QUÉ NO quiero?", icon: "🚫", tip: "Di lo que NO debe salir: cosas que el animal no tiene, personas o letras.", ej: "danta" },
];
export const stepLabel = (s) => `Paso ${s.n} · ${s.q}`;

// Cada frase se guarda en dos partes: [cómo empieza, el resto]. Así se arman los ejercicios de completar.
export const EJEMPLOS = {
  oso: {
    nombre: "oso de anteojos", art: "un", emoji: "🐻", fuente: "Prompt de ejemplo de la docente",
    donde: ["Vive en", "los bosques de niebla y los páramos de los Andes de Colombia."],
    como: ["Es", "grande y robusto, con el hocico corto, orejas pequeñas y redondas y patas fuertes."],
    color: ["Su pelo es", "negro y tiene manchas color crema alrededor de los ojos, como anteojos, y en el pecho."],
    hace: ["Está", "caminando entre frailejones y árboles cubiertos de musgo."],
    estilo: ["Quiero", "una foto realista, con luz de día."],
    no: ["No debe tener", "cuernos, ni alas, ni letras escritas."],
  },
  tortuga: {
    nombre: "tortuga charapa", art: "una", emoji: "🐢", revisar: true,
    donde: ["Vive en", "los ríos de la Amazonía y la Orinoquía."],
    como: ["Es", "una tortuga de río grande, con el caparazón ancho y plano."],
    color: "",
    hace: ["Está", "tomando el sol en una playa de arena del río."],
    estilo: ["Quiero", "un dibujo con lápices de colores."],
    no: ["No debe tener", "alas, ni personas, ni letras escritas."],
  },
  aguila: {
    nombre: "águila arpía", art: "un", emoji: "🦅", revisar: true,
    donde: ["Vive en", "las selvas tropicales."],
    como: ["Es", "un ave muy grande, con garras enormes y una corona de plumas en la cabeza."],
    color: ["Sus plumas son", "grises en la cabeza, negras en el pecho y blancas en la barriga."],
    hace: ["Está", "posada en una rama alta de un árbol."],
    estilo: ["Quiero", "una foto realista, vista desde abajo."],
    no: ["No debe tener", "personas, ni jaulas, ni letras escritas."],
  },
  delfin: {
    nombre: "delfín rosado", art: "un", emoji: "🐬", revisar: true,
    donde: ["Vive en", "los ríos de la Amazonía."],
    como: ["Tiene", "el hocico largo y delgado y una joroba pequeña en la espalda."],
    color: ["Su piel es", "rosada."],
    hace: ["Está", "nadando en el agua café del río."],
    estilo: ["Quiero", "una pintura de acuarela."],
    no: ["No debe tener", "patas, ni personas, ni letras escritas."],
  },
  manati: {
    nombre: "manatí del Caribe", art: "un", emoji: "💧", revisar: true,
    donde: ["Vive en", "ríos, ciénagas y costas del mar Caribe."],
    como: ["Es", "grande y redondo, con dos aletas y una cola ancha como una paleta."],
    color: ["Su piel es", "gris."],
    hace: ["Está", "comiendo plantas debajo del agua."],
    estilo: ["Quiero", "un dibujo animado, con colores suaves."],
    no: ["No debe tener", "dientes de tiburón, ni personas, ni letras escritas."],
  },
  pezsierra: {
    nombre: "pez sierra", art: "un", emoji: "🐟", revisar: true,
    donde: ["Vive en", "aguas poco profundas, cerca de las costas."],
    como: ["Es", "un pez largo, con el hocico plano y muy largo, lleno de dientes a los lados, como una sierra."],
    color: "",
    hace: ["Está", "nadando cerca del fondo arenoso del mar."],
    estilo: ["Quiero", "una foto realista, bajo el agua."],
    no: ["No debe tener", "patas, ni personas, ni letras escritas."],
  },
  danta: {
    nombre: "danta de montaña", art: "una", emoji: "⛰️", revisar: true,
    donde: ["Vive en", "los bosques de niebla y los páramos de los Andes."],
    como: ["Tiene", "una trompa corta, orejas redondas y el pelo largo y lanudo."],
    color: ["Su pelo es", "café oscuro y tiene el borde de los labios blanco."],
    hace: ["Está", "caminando por el páramo, entre la niebla."],
    estilo: ["Quiero", "una ilustración como de libro de cuentos."],
    no: ["No debe tener", "cuernos, ni rayas, ni letras escritas."],
  },
};
export const ANIMAL_IDS = Object.keys(EJEMPLOS);

// Partes [inicio, resto] de un paso; el paso 1 se arma con el nombre.
export function parts(id, key) {
  const a = EJEMPLOS[id];
  if (key === "quien") return ["Mi animal es", `${a.art} ${a.nombre}.`];
  return a[key] || null;
}
export function frase(id, key) {
  const p = parts(id, key);
  return p ? `${p[0]} ${p[1]}` : "";
}
export function promptCompleto(id, keys = STEPS.map((s) => s.key)) {
  return keys.map((k) => frase(id, k)).filter(Boolean).join(" ");
}
// Animales que tienen dato para todos estos pasos.
export const animalsWith = (keys) => ANIMAL_IDS.filter((id) => keys.every((k) => parts(id, k)));

// Frases vagas: lo que pasa cuando un prompt no da detalles.
export const VAGO = {
  quien: "un animal.",
  donde: "en un lugar.",
  como: "bonito.",
  color: "de colores.",
  hace: "haciendo algo.",
  estilo: "como sea.",
  no: "",
};
