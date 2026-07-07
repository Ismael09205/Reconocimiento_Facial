import json
import logging
import os
from datetime import datetime
from config import LOG_FILE

# ─── Configuracion del logger ────────────────────────────────────────────
logging.basicConfig(
    filename=LOG_FILE,
    level=logging.INFO,
    format="%(asctime)s | %(levelname)s | %(message)s",
    datefmt="%Y-%m-%d %H:%M:%S",
    encoding="utf-8"
)
_logger = logging.getLogger("auditoria")

# Archivo JSON con historial estructurado
_HISTORIAL_FILE = os.path.join(os.path.dirname(LOG_FILE), "historial.json")


def registrar_evento(tipo: str, datos: dict):
    """
    Registra un evento en el log y en el historial JSON.
    tipos: ACCESO_OK | ACCESO_DENEGADO | REGISTRO | ELIMINACION | ERROR
    """
    mensaje = f"[{tipo}] {json.dumps(datos, ensure_ascii=False)}"
    _logger.info(mensaje)
    _guardar_historial(tipo, datos)


def registrar_acceso(autorizado: bool, nombre: str | None, confianza: float, ip: str):
    """Registra un intento de acceso."""
    tipo = "ACCESO_OK" if autorizado else "ACCESO_DENEGADO"
    datos = {
        "usuario": nombre or "desconocido",
        "confianza": confianza,
        "ip": ip,
        "resultado": "autorizado" if autorizado else "denegado"
    }
    registrar_evento(tipo, datos)


def registrar_registro_usuario(nombre: str, exito: bool, ip: str):
    """Registra el intento de registrar un nuevo usuario."""
    datos = {
        "usuario": nombre,
        "resultado": "exito" if exito else "fallido",
        "ip": ip
    }
    registrar_evento("REGISTRO", datos)


def registrar_eliminacion(nombre: str, exito: bool, ip: str):
    """Registra la eliminacion de un usuario."""
    datos = {
        "usuario": nombre,
        "resultado": "exito" if exito else "fallido",
        "ip": ip
    }
    registrar_evento("ELIMINACION", datos)


def obtener_historial(limite: int = 50) -> list:
    """
    Devuelve los ultimos N eventos del historial en orden descendente.
    """
    if not os.path.exists(_HISTORIAL_FILE):
        return []

    try:
        with open(_HISTORIAL_FILE, "r", encoding="utf-8") as f:
            historial = json.load(f)
        # Retornar los ultimos 'limite' eventos mas recientes primero
        return list(reversed(historial[-limite:]))
    except (json.JSONDecodeError, IOError):
        return []


def obtener_estadisticas() -> dict:
    """Devuelve estadisticas basicas del sistema."""
    historial = obtener_historial(limite=1000)

    total = len(historial)
    autorizados = sum(1 for e in historial if e.get("tipo") == "ACCESO_OK")
    denegados   = sum(1 for e in historial if e.get("tipo") == "ACCESO_DENEGADO")
    registros   = sum(1 for e in historial if e.get("tipo") == "REGISTRO")

    return {
        "total_eventos": total,
        "accesos_autorizados": autorizados,
        "accesos_denegados": denegados,
        "registros_usuario": registros
    }


# ─── Utilidad interna ────────────────────────────────────────────────────

def _guardar_historial(tipo: str, datos: dict):
    """Agrega un evento al archivo historial.json."""
    evento = {
        "id": _generar_id(),
        "tipo": tipo,
        "fecha": datetime.now().strftime("%Y-%m-%d"),
        "hora": datetime.now().strftime("%H:%M:%S"),
        "datos": datos
    }

    historial = []
    if os.path.exists(_HISTORIAL_FILE):
        try:
            with open(_HISTORIAL_FILE, "r", encoding="utf-8") as f:
                historial = json.load(f)
        except (json.JSONDecodeError, IOError):
            historial = []

    historial.append(evento)

    # Limitar a los ultimos 500 eventos para no crecer indefinidamente
    if len(historial) > 500:
        historial = historial[-500:]

    with open(_HISTORIAL_FILE, "w", encoding="utf-8") as f:
        json.dump(historial, f, ensure_ascii=False, indent=2)


def _generar_id() -> str:
    """Genera un ID unico basado en timestamp."""
    return datetime.now().strftime("%Y%m%d%H%M%S%f")
