// Respuestas fijas de Honti: se usan en el modo demo y cuando la IA del servidor no responde.
// Solo hablan de prompts, imágenes con IA, la IA, y del animal y su amenaza en general (sin inventar datos de ningún animal).
import { norm } from "./util.js";
import { STEPS, DEFINICIONES, promptCompleto } from "./ejemplos.js";

export const PERSONAL_RE = /(@|\b\d{7,}\b|\bme llamo\b|\bmi nombre es\b|\bvivo en\b|\bmi direcci[oó]n\b|\bmi tel[eé]fono\b|\bmi celular\b)/i;

const RULES = [
  { k: ["prompting"], a: DEFINICIONES.prompting + " ¡Es lo que estás practicando!" },
  { k: ["prompt", "promt", "pront"], a: DEFINICIONES.prompt + " Un buen prompt responde los 7 pasos, en orden." },
  { k: ["7 pasos", "siete pasos", "pasos"], a: "Los 7 pasos son: " + STEPS.map((s) => s.q).join(" ") + " Así la IA entiende lo que quieres." },
  { k: ["quien es", "paso 1"], a: "Paso 1 · ¿QUIÉN es? Empieza así: \"Mi animal es un ___\"." },
  { k: ["donde vive", "paso 2"], a: "Paso 2 · ¿DÓNDE vive? Cuenta el lugar: río, selva, páramo o mar. Los datos salen de la ficha de tu animal." },
  { k: ["como es", "paso 3", "forma", "tamano"], a: "Paso 3 · ¿CÓMO es? Di su tamaño y su forma: patas, cola, pico, aletas…" },
  { k: ["color", "paso 4"], a: "Paso 4 · ¿DE QUÉ COLOR? Mira la foto real de tu animal y di los colores de su piel, pelo o plumas." },
  { k: ["haciendo", "paso 5"], a: "Paso 5 · ¿QUÉ está haciendo? Nadando, comiendo, volando, descansando… ¡Tú eliges!" },
  { k: ["estilo", "foto", "dibujo", "pintura", "paso 6"], a: "Paso 6 · ¿CÓMO quiero la imagen? Foto realista, dibujo animado o acuarela. También la luz: de día o al atardecer." },
  { k: ["no quiero", "paso 7", "cuernos", "letras"], a: "Paso 7 · ¿QUÉ NO quiero? Di lo que no debe salir. Por ejemplo: \"No debe tener cuernos, ni personas, ni letras escritas\"." },
  { k: ["ejemplo"], a: "Mira este ejemplo: " + promptCompleto("oso") },
  { k: ["turing"], a: "En 1950, Alan Turing preguntó: ¿pueden pensar las máquinas? Fue el comienzo de muchas ideas sobre la IA." },
  { k: ["eliza"], a: "ELIZA nació en 1966. Fue uno de los primeros programas para conversar con una computadora." },
  { k: ["deep blue", "ajedrez"], a: "En 1997, la computadora Deep Blue, de IBM, le ganó al campeón mundial de ajedrez." },
  { k: ["historia", "primera ia", "cuando nacio", "quien invento"], a: "La historia de la IA empezó hace más de 70 años: en 1950 Alan Turing preguntó si las máquinas pueden pensar, y en 1956 se empezó a usar el nombre «inteligencia artificial»." },
  { k: ["gemini"], a: "Gemini es la IA de Google. En el colegio la usamos con la cuenta del colegio para crear la imagen de tu animal." },
  { k: ["chatgpt", "openai", "dall"], a: "ChatGPT y DALL·E son de la empresa OpenAI. DALL·E crea imágenes con palabras desde 2021." },
  { k: ["claude", "anthropic"], a: "Claude es la IA de la empresa Anthropic." },
  { k: ["copilot", "microsoft"], a: "Copilot es la IA de Microsoft." },
  { k: ["siri", "apple", "alexa", "amazon"], a: "Siri es el asistente de voz de Apple y Alexa es el de Amazon. Los dos usan IA para entender lo que dices." },
  { k: ["empresa"], a: "Detrás de cada IA hay una empresa: Google creó Gemini, OpenAI creó ChatGPT, Anthropic creó Claude y Microsoft creó Copilot." },
  { k: ["equivoca", " error", " mal "], a: "Sí, la IA se puede equivocar. Por eso comparas su imagen con la foto real y mejoras tu prompt." },
  { k: ["como funciona", "como aprende", "aprende"], a: "La IA aprendió mirando muchísimos ejemplos. Cuando le escribes, busca lo que más se parece a tus palabras y crea algo nuevo." },
  { k: ["imagen", "dibuja", "crear"], a: "La IA de imágenes lee tu prompt y dibuja lo que entiende. Si le das más detalles, la imagen sale más parecida a lo que quieres." },
  { k: ["amenaza", "peligro", "extincion", "cuidar", "proteger"], a: "Muchos animales están en peligro porque pierden el lugar donde viven, por la caza o por la contaminación. La amenaza de tu animal está en la ficha que te da tu profe." },
  { k: ["inteligencia artificial", "que es la ia", " ia", "ia "], a: "La IA es un programa que aprendió mirando muchísimos ejemplos. No piensa ni siente como una persona, y se puede equivocar." },
  { k: ["animal"], a: "Tu animal está en peligro y tu imagen puede ayudar a que lo conozcan. Usa los datos de su ficha para tu prompt." },
];

// Saludos, gracias y despedidas: Honti contesta con cariño y vuelve al tema.
const SOCIAL = [
  { k: [" hola ", " holi ", " buenas ", " buenos dias ", " buenas tardes ", " hey ", " saludos "], a: "¡Hola! 🐾 Qué bueno verte. Pregúntame sobre prompts, imágenes con IA, la historia de la IA o tu animal en peligro." },
  { k: [" como estas ", " que tal ", " como te va "], a: "¡Muy bien, moviendo la cola! 🐶 ¿Y tú? Cuéntame qué quieres saber de prompts o de tu animal." },
  { k: [" gracias ", " muchas gracias ", " thank "], a: "¡Con gusto! 💛 Aquí estoy si quieres preguntar otra cosa." },
  { k: [" chao ", " adios ", " hasta luego ", " bye ", " nos vemos "], a: "¡Hasta pronto! 🐾 Sigue practicando tus misiones." },
  { k: [" quien eres ", " como te llamas ", " eres un perro ", " que eres "], a: "Soy Honti, el perro del colegio Ser School. Te ayudo a aprender a pedirle imágenes a una IA. 🐶" },
];

const CURIOUS_RE = /^(por que|porque|como|que pasa si|que pasaria|cuando|quien|para que|cual|sera que|es verdad)/;

export function localReply(msg) {
  const raw = String(msg || "");
  if (PERSONAL_RE.test(raw)) {
    return { text: "Mejor no me cuentes datos personales, como tu nombre, tu dirección o tu teléfono. Pregúntame sobre prompts, la IA o tu animal. 🐾", enTema: false, curiosa: false };
  }
  const t = " " + norm(raw).replace(/[¿?¡!.,;:]/g, " ").replace(/\s+/g, " ") + " ";
  const rule = RULES.find((r) => r.k.some((k) => t.includes(k)));
  if (!rule) {
    const social = SOCIAL.find((r) => r.k.some((k) => t.includes(k)));
    if (social) return { text: social.a, enTema: true, curiosa: false };
    return { text: "¡Qué buena pregunta! Pero yo solo sé de prompts, de imágenes con IA, de la IA y de tu animal en peligro. ¿Me preguntas algo de eso?", enTema: false, curiosa: false };
  }
  const q = norm(raw).replace(/[¿¡]/g, "").trim();
  const curiosa = raw.includes("?") && raw.trim().length >= 15 && CURIOUS_RE.test(q);
  return { text: rule.a, enTema: true, curiosa };
}
