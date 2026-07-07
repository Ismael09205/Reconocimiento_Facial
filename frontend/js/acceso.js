// Logica de la pagina de validacion de acceso
// Requiere: camara.js cargado antes

const _video           = document.getElementById("video");
const _btnAbrir        = document.getElementById("btn-abrir-camara");
const _btnCerrar       = document.getElementById("btn-cerrar-camara");
const _btnValidar      = document.getElementById("btn-validar");
const _alerta          = document.getElementById("alerta-acceso");
const _panel           = document.getElementById("panel-resultado");
const _textoResultado  = document.getElementById("texto-resultado");
const _btnAceptar      = document.getElementById("btn-aceptar-resultado");
const _indicador       = document.getElementById("indicador-servidor");
const _textoEstado     = document.getElementById("texto-estado");
const _placeholder     = document.getElementById("placeholder-camara");

let _stream     = null;
let _verificando = false;

// ─── Inicializacion ───────────────────────────────────────────────────

window.addEventListener("load", async () => {
  await verificarServidor();
});

_btnAceptar.addEventListener("click", cerrarPanel);

async function verificarServidor() {
  try {
    const { ok, datos } = await apiFetch("/estado");
    if (ok) {
      _indicador.className = "indicador activo";
      _textoEstado.textContent =
        `Servidor activo - ${datos.usuarios_registrados} usuario(s) registrado(s)`;
    }
  } catch {
    _indicador.className = "indicador error";
    _textoEstado.textContent = "Servidor no disponible";
  }
}

// ─── Control de camara ────────────────────────────────────────────────

_btnAbrir.addEventListener("click", async () => {
  try {
    _stream = await navigator.mediaDevices.getUserMedia({
      video: { width: 640, height: 480 },
    });
    _video.srcObject = _stream;
    await _video.play();

    _placeholder.classList.add("oculto");
    _btnAbrir.classList.add("oculto");
    _btnCerrar.classList.remove("oculto");
    _btnValidar.disabled = false;
    mostrarAlerta(_alerta, null);
  } catch {
    mostrarAlerta(_alerta, "No se pudo acceder a la camara. Verifica los permisos.", "error");
  }
});

_btnCerrar.addEventListener("click", () => {
  detenerCamara();
  _btnAbrir.classList.remove("oculto");
  _btnCerrar.classList.add("oculto");
  _btnValidar.disabled = true;
  _placeholder.classList.remove("oculto");
});

function detenerCamara() {
  if (_stream) {
    _stream.getTracks().forEach((t) => t.stop());
    _stream = null;
    _video.srcObject = null;
  }
}

// ─── Validacion de acceso ─────────────────────────────────────────────

_btnValidar.addEventListener("click", async (e) => {
  e.preventDefault();
  e.stopPropagation();
  if (_verificando || !_stream) return;
  _verificando = true;
  _btnValidar.disabled = true;
  _btnValidar.textContent = "Verificando...";
  cerrarPanel();
  mostrarAlerta(_alerta, null);

  try {
    console.log("[acceso] capturando frame...");
    const imagenB64 = capturarFrame(_video);
    console.log("[acceso] enviando al backend...");
    const { ok, datos } = await apiFetch("/validar", {
      method: "POST",
      body: JSON.stringify({ imagen: imagenB64 }),
    });
    console.log("[acceso] respuesta recibida:", ok, datos);

    if (!ok) {
      mostrarAlerta(_alerta, datos.error || "Error al validar", "error");
      rehabilitarBoton();
      return;
    }

    mostrarPanel(datos);
  } catch (err) {
    console.error("[acceso] error:", err);
    mostrarAlerta(_alerta, "No se pudo conectar con el servidor.", "error");
    rehabilitarBoton();
  }
});

// ─── Panel de resultado ───────────────────────────────────────────────

function mostrarPanel(datos) {
  const clase = datos.autorizado ? "autorizado" : "denegado";
  const mensaje = datos.autorizado
    ? `Acceso autorizado - ${datos.nombre}  (${datos.confianza}%)`
    : (datos.mensaje || "Acceso denegado");

  _textoResultado.textContent = mensaje;
  _panel.className = "panel-resultado " + clase;
}

function cerrarPanel() {
  _panel.className = "panel-resultado oculto";
  _textoResultado.textContent = "";
  rehabilitarBoton();
}

function rehabilitarBoton() {
  _verificando = false;
  _btnValidar.disabled = false;
  _btnValidar.textContent = "Verificar acceso";
}
