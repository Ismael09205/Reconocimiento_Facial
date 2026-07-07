import os
import face_recognition
import numpy as np
import cv2
import base64
from config import ROSTROS_DIR, TOLERANCIA, MODELO, ESCALA_FRAME

# ─── Codificaciones en memoria ──────────────────────────────────────────
_codificaciones = []   # lista de arrays numpy con las codificaciones
_nombres        = []   # lista de nombres correspondientes


def cargar_rostros():
    """Carga los rostros registrados desde disco y los codifica en memoria."""
    global _codificaciones, _nombres
    _codificaciones = []
    _nombres = []

    archivos = [f for f in os.listdir(ROSTROS_DIR)
                if f.lower().endswith((".jpg", ".jpeg", ".png"))]

    for archivo in archivos:
        ruta = os.path.join(ROSTROS_DIR, archivo)
        imagen = face_recognition.load_image_file(ruta)
        codificaciones = face_recognition.face_encodings(imagen)

        if codificaciones:
            # Nombre = nombre del archivo sin extension
            nombre = os.path.splitext(archivo)[0]
            _codificaciones.append(codificaciones[0])
            _nombres.append(nombre)

    return len(_codificaciones)


def registrar_rostro(imagen_base64: str, nombre: str) -> dict:
    """
    Registra un nuevo rostro a partir de una imagen en base64.
    Devuelve dict con 'exito' y 'mensaje'.
    """
    try:
        imagen_np = _base64_a_numpy(imagen_base64)
        if imagen_np is None:
            return {"exito": False, "mensaje": "No se pudo decodificar la imagen"}

        codificaciones = face_recognition.face_encodings(imagen_np)
        if not codificaciones:
            return {"exito": False, "mensaje": "No se detecto ningun rostro en la imagen"}

        # Guardar la imagen en disco
        nombre_seguro = _sanitizar_nombre(nombre)
        ruta = os.path.join(ROSTROS_DIR, f"{nombre_seguro}.jpg")

        imagen_bgr = cv2.cvtColor(imagen_np, cv2.COLOR_RGB2BGR)
        cv2.imwrite(ruta, imagen_bgr)

        # Recargar todas las codificaciones
        cargar_rostros()

        return {"exito": True, "mensaje": f"Usuario '{nombre}' registrado correctamente"}

    except Exception as e:
        return {"exito": False, "mensaje": f"Error al registrar: {str(e)}"}


def validar_acceso(imagen_base64: str) -> dict:
    """
    Valida si el rostro en la imagen coincide con alguno registrado.
    Devuelve dict con 'autorizado', 'nombre', 'confianza' y 'mensaje'.
    """
    try:
        if not _codificaciones:
            cargar_rostros()

        if not _codificaciones:
            return {
                "autorizado": False,
                "nombre": None,
                "confianza": 0,
                "mensaje": "No hay usuarios registrados en el sistema"
            }

        imagen_np = _base64_a_numpy(imagen_base64)
        if imagen_np is None:
            return {
                "autorizado": False,
                "nombre": None,
                "confianza": 0,
                "mensaje": "No se pudo decodificar la imagen"
            }

        # Reducir escala para mayor velocidad
        imagen_reducida = cv2.resize(imagen_np, (0, 0), fx=ESCALA_FRAME, fy=ESCALA_FRAME)
        imagen_rgb = cv2.cvtColor(imagen_reducida, cv2.COLOR_BGR2RGB)

        ubicaciones = face_recognition.face_locations(imagen_rgb, model=MODELO)
        codificaciones_foto = face_recognition.face_encodings(imagen_rgb, ubicaciones)

        if not codificaciones_foto:
            return {
                "autorizado": False,
                "nombre": None,
                "confianza": 0,
                "mensaje": "No se detecto ningun rostro en la imagen"
            }

        # Comparar con todos los registrados
        cod_foto = codificaciones_foto[0]
        distancias = face_recognition.face_distance(_codificaciones, cod_foto)
        coincidencias = face_recognition.compare_faces(_codificaciones, cod_foto, tolerance=TOLERANCIA)

        mejor_idx = int(np.argmin(distancias))
        mejor_distancia = float(distancias[mejor_idx])
        confianza = round((1 - mejor_distancia) * 100, 1)

        if coincidencias[mejor_idx]:
            return {
                "autorizado": True,
                "nombre": _nombres[mejor_idx],
                "confianza": confianza,
                "mensaje": f"Acceso autorizado para {_nombres[mejor_idx]}"
            }
        else:
            return {
                "autorizado": False,
                "nombre": None,
                "confianza": confianza,
                "mensaje": "Rostro no reconocido"
            }

    except Exception as e:
        return {
            "autorizado": False,
            "nombre": None,
            "confianza": 0,
            "mensaje": f"Error en validacion: {str(e)}"
        }


def listar_usuarios() -> list:
    """Devuelve la lista de nombres de usuarios registrados."""
    archivos = [f for f in os.listdir(ROSTROS_DIR)
                if f.lower().endswith((".jpg", ".jpeg", ".png"))]
    return [os.path.splitext(f)[0] for f in sorted(archivos)]


def eliminar_usuario(nombre: str) -> dict:
    """Elimina el rostro de un usuario registrado."""
    nombre_seguro = _sanitizar_nombre(nombre)
    ruta = os.path.join(ROSTROS_DIR, f"{nombre_seguro}.jpg")

    if os.path.exists(ruta):
        os.remove(ruta)
        cargar_rostros()
        return {"exito": True, "mensaje": f"Usuario '{nombre}' eliminado"}

    return {"exito": False, "mensaje": f"Usuario '{nombre}' no encontrado"}


# ─── Utilidades internas ─────────────────────────────────────────────────

def _base64_a_numpy(imagen_base64: str) -> np.ndarray | None:
    """Convierte una imagen en base64 a un array numpy RGB."""
    try:
        # Eliminar prefijo data:image/...;base64, si existe
        if "," in imagen_base64:
            imagen_base64 = imagen_base64.split(",")[1]

        datos = base64.b64decode(imagen_base64)
        arr = np.frombuffer(datos, dtype=np.uint8)
        imagen = cv2.imdecode(arr, cv2.IMREAD_COLOR)
        return imagen
    except Exception:
        return None


def _sanitizar_nombre(nombre: str) -> str:
    """Elimina caracteres no permitidos en nombres de archivo."""
    caracteres_no_permitidos = '/\\:*?"<>|'
    for c in caracteres_no_permitidos:
        nombre = nombre.replace(c, "_")
    return nombre.strip()
