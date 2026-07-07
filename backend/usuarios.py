import os
from config import ROSTROS_DIR


def listar_usuarios() -> list:
    """
    Devuelve la lista de usuarios registrados con metadatos basicos.
    Cada elemento: { nombre, archivo, tamano_kb }
    """
    if not os.path.exists(ROSTROS_DIR):
        return []

    usuarios = []
    for archivo in sorted(os.listdir(ROSTROS_DIR)):
        if archivo.lower().endswith((".jpg", ".jpeg", ".png")):
            ruta = os.path.join(ROSTROS_DIR, archivo)
            nombre = os.path.splitext(archivo)[0]
            tamano = os.path.getsize(ruta) // 1024  # en KB
            usuarios.append({
                "nombre": nombre,
                "archivo": archivo,
                "tamano_kb": tamano
            })

    return usuarios


def usuario_existe(nombre: str) -> bool:
    """Comprueba si ya existe un usuario con ese nombre."""
    nombres = [u["nombre"] for u in listar_usuarios()]
    return nombre.strip() in nombres


def total_usuarios() -> int:
    """Retorna el numero total de usuarios registrados."""
    return len(listar_usuarios())
