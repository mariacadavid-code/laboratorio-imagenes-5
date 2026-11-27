// Configuración general del Laboratorio de imágenes 5°. Este archivo es público (va en GitHub):
// aquí NO van claves, nombres ni códigos de estudiantes.
window.APP_CONFIG = {
  // Entrada con la cuenta del colegio (la misma app de Google de Python 9°; el ID de cliente es público).
  CLIENT_ID: "425270464630-pr81594b0hruguj1hi6f5g8u3ifupc5p.apps.googleusercontent.com",
  DOMAIN: "serschool.edu.co",
  // URL del Web App de Apps Script (termina en /exec).
  // Vacío = MODO DEMO: todo se guarda solo en este navegador y el chat usa respuestas fijas.
  API_URL: "https://script.google.com/macros/s/AKfycbyBkFTUygYENE8SNNDVw7HR9pG5O0MB9lTWtwmuDyWAGtT6mpGR8V1hKRVxqNRTtfXofw/exec",

  // Ejercicios que hay que resolver para completar una misión (la práctica sigue después, sin fin).
  MISSION_GOAL: 4,

  // Práctica a la medida con Honti (igual que en 9°): topes por día.
  AI_DAILY_EX: 12,
  AI_DAILY_XP: 200,
  // Puntos por ejercicio según el rango (Manantial, Arroyo, Río, Cascada, Océano).
  AI_XP: [10, 20, 35, 50, 75],

  // Charla con Honti: mensajes por día y largo máximo de cada mensaje.
  CHAT_DAILY_MSG: 30,
  CHAT_MAX_LEN: 200,
};

// Solo en este computador: abrir con ?demo para probar sin conectarse al Apps Script.
if (["localhost", "127.0.0.1"].includes(location.hostname) && new URLSearchParams(location.search).has("demo")) {
  window.APP_CONFIG.API_URL = "";
}
