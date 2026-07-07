// Logica de la pagina de registro de usuarios
// Requiere: camara.js cargado antes

const _video        = document.getElementById("video");
const _preview      = document.getElementById("imagen-preview");
const _btnAbrir     = document.getElementById("btn-abrir-camara");
const _btnCerrar    = document.getElementById("btn-cerrar-camara");
const _btnCapturar  = document.getElementById("btn-capturar");
const _btnRepetir   = document.getElementById("btn-repetir");
const _btnRegistrar = document.getElementById("btn-registrar");
const _inputNombre  = document.getElementById("input-nombre");
const _alerta       = document.getElementById("alerta-registro");
const _alertaUsers  = document.getElementById("alerta-usuarios");
const _tbodyUsers   = document.getElementById("tbody-usuarios");
const _btnActualizar= document.getElementById("btn-actualizar-lista");
const _indicador    = document.getElementById("indicador-servidor");
const _textoEstado  = document.getElementById("texto-estado");
const _placeholder  = document.getElementById("placeholder-camara");

let _stream         = null;
let _imagenCapturada = null;  // base64 de la foto tomada

// ─── Inicializacion ───────────────────────────────────────────────────

window.addEventListener("load", async () => {
  await verificarServidor();
  await cargarUsuarios();
});

async function verificarServidor() {
  try {
    const { ok, datos } = await apiFetch("/estado");
    if (ok) {
      _indicador.className = "indicador activo";
      _textoEstado.textContent =
        `Servidor activo - ${datos.usuarios_registrados} usuario(s)`;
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
    _btnCapturar.classList.remove("oculto");
    mostrarAlerta(_alerta, null);
  } catch {
    mostrarAlerta(_alerta, "No se pudo acceder a la camara. Verifica los permisos.", "error");
  }
});

_btnCerrar.addEventListener("click", () => {
  detenerCamara();
  resetearEstado();
});

function detenerCamara() {
  if (_stream) {
    _stream.getTracks().forEach((t) => t.stop());
    _stream = null;
    _video.srcObject = null;
  }
}

function resetearEstado() {
  _imagenCapturada = null;
  _preview.classList.add("oculto");
  _placeholder.classList.remove("oculto");
  _btnAbrir.classList.remove("oculto");
  _btnCerrar.classList.add("oculto");
  _btnCapturar.classList.add("oculto");
  _btnRepetir.classList.add("oculto");
  _btnRegistrar.classList.add("oculto");
  _btnRegistrar.disabled = true;
}

// ─── Captura de foto ─────────────────────────────────────────────────

_btnCapturar.addEventListener("click", () => {
  _imagenCapturada = capturarFrame(_video);

  // Mostrar la preview
  _preview.src = _imagenCapturada;
  _preview.classList.remove("oculto");
  _video.style.display = "none";

  _btnCapturar.classList.add("oculto");
  _btnRepetir.classList.remove("oculto");
  _btnRegistrar.classList.remove("oculto");
  _btnRegistrar.disabled = false;
});

_btnRepetir.addEventListener("click", () => {
  _imagenCapturada = null;
  _preview.classList.add("oculto");
  _preview.src = "";
  _video.style.display = "";

  _btnCapturar.classList.remove("oculto");
  _btnRepetir.classList.add("oculto");
  _btnRegistrar.classList.add("oculto");
  _btnRegistrar.disabled = true;
  mostrarAlerta(_alerta, null);
});

// ─── Registro de usuario ─────────────────────────────────────────────

_btnRegistrar.addEventListener("click", async () => {
  const nombre = _inputNombre.value.trim();
  if (!nombre) {
    mostrarAlerta(_alerta, "Debes ingresar un nombre para el usuario.", "advertencia");
    _inputNombre.focus();
    return;
  }

  if (!_imagenCapturada) {
    mostrarAlerta(_alerta, "Primero captura una foto del rostro.", "advertencia");
    return;
  }

  _btnRegistrar.disabled = true;
  _btnRegistrar.textContent = "Registrando...";
  mostrarAlerta(_alerta, null);

  try {
    const { ok, datos } = await apiFetch("/registrar", {
      method: "POST",
      body: JSON.stringify({ nombre, imagen: _imagenCapturada }),
    });

    if (ok && datos.exito) {
      mostrarAlerta(_alerta, datos.mensaje, "exito");
      _inputNombre.value = "";
      detenerCamara();
      resetearEstado();
      await cargarUsuarios();
    } else {
      mostrarAlerta(_alerta, datos.error || datos.mensaje || "Error al registrar.", "error");
    }
  } catch {
    mostrarAlerta(_alerta, "No se pudo conectar con el servidor.", "error");
  } finally {
    _btnRegistrar.disabled = false;
    _btnRegistrar.textContent = "Registrar usuario";
  }
});

// ─── Lista de usuarios ────────────────────────────────────────────────

_btnActualizar.addEventListener("click", cargarUsuarios);

async function cargarUsuarios() {
  _tbodyUsers.innerHTML =
    '<tr><td colspan="5" class="texto-centro" style="color:var(--texto-suave)">Cargando...</td></tr>';

  try {
    const { ok, datos } = await apiFetch("/usuarios");
    if (!ok || !datos.usuarios.length) {
      _tbodyUsers.innerHTML =
        '<tr><td colspan="5" class="texto-centro" style="color:var(--texto-suave)">Sin usuarios registrados</td></tr>';
      return;
    }

    _tbodyUsers.innerHTML = datos.usuarios
      .map((u, i) => `
        <tr>
          <td>${i + 1}</td>
          <td>${u.nombre}</td>
          <td style="font-size:13px;color:var(--texto-suave)">${u.archivo}</td>
          <td style="font-size:13px">${u.tamano_kb} KB</td>
          <td>
            <button class="btn btn-peligro"
                    style="padding:5px 12px;font-size:12px"
                    onclick="eliminarUsuario('${u.nombre}')">
              Eliminar
            </button>
          </td>
        </tr>`)
      .join("");
  } catch {
    _tbodyUsers.innerHTML =
      '<tr><td colspan="5" class="texto-centro" style="color:var(--peligro)">Error al cargar usuarios</td></tr>';
  }
}

async function eliminarUsuario(nombre) {
  if (!confirm(`Eliminar al usuario "${nombre}"?`)) return;

  try {
    const { ok, datos } = await apiFetch(`/usuarios/${encodeURIComponent(nombre)}`, {
      method: "DELETE",
    });

    mostrarAlerta(
      _alertaUsers,
      datos.mensaje,
      ok && datos.exito ? "exito" : "error"
    );

    if (ok && datos.exito) {
      await cargarUsuarios();
    }
  } catch {
    mostrarAlerta(_alertaUsers, "Error al eliminar el usuario.", "error");
  }
}
