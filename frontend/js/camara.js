// URL base del backend
const API_BASE = "http://localhost:5001/api";

// ─── Utilidades comunes ───────────────────────────────────────────────

/**
 * Realiza un fetch JSON con manejo basico de errores.
 */
async function apiFetch(ruta, opciones = {}) {
  const respuesta = await fetch(API_BASE + ruta, {
    headers: { "Content-Type": "application/json" },
    ...opciones,
  });
  const datos = await respuesta.json();
  return { ok: respuesta.ok, estado: respuesta.status, datos };
}

/**
 * Captura un frame del elemento video y lo convierte a base64.
 */
function capturarFrame(videoEl, ancho = 640, alto = 480) {
  const canvas = document.createElement("canvas");
  canvas.width  = ancho;
  canvas.height = alto;
  const ctx = canvas.getContext("2d");
  ctx.drawImage(videoEl, 0, 0, ancho, alto);
  return canvas.toDataURL("image/jpeg", 0.9); // base64 JPEG
}

/**
 * Muestra u oculta una alerta.
 * @param {HTMLElement} el - Elemento de alerta
 * @param {string} mensaje - Texto a mostrar (null para ocultar)
 * @param {string} tipo - "exito" | "error" | "advertencia"
 */
function mostrarAlerta(el, mensaje, tipo = "error") {
  if (!mensaje) {
    el.classList.remove("visible");
    return;
  }
  el.className = `alerta alerta-${tipo} visible`;
  el.textContent = mensaje;
}

/**
 * Formatea una fecha ISO a formato legible.
 */
function formatearFecha(fecha, hora) {
  if (!fecha) return "-";
  return `${fecha}  ${hora || ""}`.trim();
}
