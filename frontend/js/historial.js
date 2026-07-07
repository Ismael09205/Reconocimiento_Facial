// Logica de la pagina de historial de eventos
// Requiere: camara.js cargado antes

const _tbodyHistorial  = document.getElementById("tbody-historial");
const _btnRefrescar    = document.getElementById("btn-refrescar");
const _selectLimite    = document.getElementById("select-limite");
const _contenedorStats = document.getElementById("contenedor-stats");

// Estadisticas
const _elTotal       = document.getElementById("stat-total");
const _elAutorizados = document.getElementById("stat-autorizados");
const _elDenegados   = document.getElementById("stat-denegados");
const _elUsuarios    = document.getElementById("stat-usuarios");

// ─── Inicializacion ───────────────────────────────────────────────────

window.addEventListener("load", () => {
  cargarTodo();
});

_btnRefrescar.addEventListener("click", cargarTodo);

async function cargarTodo() {
  await Promise.all([cargarEstadisticas(), cargarHistorial()]);
}

// ─── Estadisticas ─────────────────────────────────────────────────────

async function cargarEstadisticas() {
  try {
    const { ok, datos } = await apiFetch("/estadisticas");
    if (!ok) return;

    _elTotal.textContent       = datos.total_eventos;
    _elAutorizados.textContent = datos.accesos_autorizados;
    _elDenegados.textContent   = datos.accesos_denegados;
    _elUsuarios.textContent    = datos.usuarios_registrados;
  } catch {
    // Sin conexion, dejar los valores actuales
  }
}

// ─── Historial ────────────────────────────────────────────────────────

async function cargarHistorial() {
  const limite = _selectLimite ? _selectLimite.value : 50;

  _tbodyHistorial.innerHTML =
    '<tr><td colspan="5" class="texto-centro" style="color:var(--texto-suave)">Cargando...</td></tr>';

  try {
    const { ok, datos } = await apiFetch(`/historial?limite=${limite}`);

    if (!ok || !datos.eventos.length) {
      _tbodyHistorial.innerHTML =
        '<tr><td colspan="5" class="texto-centro" style="color:var(--texto-suave)">Sin eventos registrados</td></tr>';
      return;
    }

    _tbodyHistorial.innerHTML = datos.eventos.map(renderFila).join("");
  } catch {
    _tbodyHistorial.innerHTML =
      '<tr><td colspan="5" class="texto-centro" style="color:var(--peligro)">Error al cargar el historial</td></tr>';
  }
}

function renderFila(evento) {
  const tipoClase  = obtenerClaseTipo(evento.tipo);
  const tipoLabel  = traducirTipo(evento.tipo);
  const usuario    = evento.datos?.usuario || "-";
  const resultado  = evento.datos?.resultado || "-";
  const resultClase = resultado === "autorizado" || resultado === "exito"
    ? "etiqueta-exito"
    : resultado === "denegado" || resultado === "fallido"
      ? "etiqueta-error"
      : "etiqueta-neutra";
  const ip = evento.datos?.ip || "-";
  const fecha = formatearFecha(evento.fecha, evento.hora);

  return `
    <tr>
      <td>${fecha}</td>
      <td><span class="etiqueta ${tipoClase}">${tipoLabel}</span></td>
      <td>${usuario}</td>
      <td><span class="etiqueta ${resultClase}">${resultado}</span></td>
      <td style="color:var(--texto-suave);font-size:13px">${ip}</td>
    </tr>`;
}

function obtenerClaseTipo(tipo) {
  const mapa = {
    ACCESO_OK:       "etiqueta-exito",
    ACCESO_DENEGADO: "etiqueta-error",
    REGISTRO:        "etiqueta-info",
    ELIMINACION:     "etiqueta-neutra",
    ERROR:           "etiqueta-error",
  };
  return mapa[tipo] || "etiqueta-neutra";
}

function traducirTipo(tipo) {
  const mapa = {
    ACCESO_OK:       "Acceso OK",
    ACCESO_DENEGADO: "Denegado",
    REGISTRO:        "Registro",
    ELIMINACION:     "Eliminacion",
    ERROR:           "Error",
  };
  return mapa[tipo] || tipo;
}
