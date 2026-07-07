from flask import Flask, request, jsonify
from flask_cors import CORS
import reconocimiento
import auditoria
import usuarios
from config import HOST, PORT, DEBUG

app = Flask(__name__)
CORS(app)  # Permitir peticiones desde el frontend

# Cargar rostros al iniciar
reconocimiento.cargar_rostros()
print(f"[INICIO] {usuarios.total_usuarios()} usuario(s) cargado(s) en memoria")


# ─── Rutas de acceso ─────────────────────────────────────────────────────

@app.route("/api/validar", methods=["POST"])
def validar():
    """Recibe una imagen y valida si el rostro tiene acceso."""
    datos = request.get_json()
    if not datos or "imagen" not in datos:
        return jsonify({"error": "Se requiere el campo 'imagen' en base64"}), 400

    ip_cliente = request.remote_addr
    resultado = reconocimiento.validar_acceso(datos["imagen"])

    # Registrar en auditoria
    auditoria.registrar_acceso(
        autorizado=resultado["autorizado"],
        nombre=resultado.get("nombre"),
        confianza=resultado.get("confianza", 0),
        ip=ip_cliente
    )

    return jsonify(resultado)


# ─── Rutas de usuarios ───────────────────────────────────────────────────

@app.route("/api/usuarios", methods=["GET"])
def listar():
    """Devuelve la lista de usuarios registrados."""
    lista = usuarios.listar_usuarios()
    return jsonify({"usuarios": lista, "total": len(lista)})


@app.route("/api/registrar", methods=["POST"])
def registrar():
    """Registra un nuevo usuario con su imagen facial."""
    datos = request.get_json()
    if not datos or "imagen" not in datos or "nombre" not in datos:
        return jsonify({"error": "Se requieren los campos 'nombre' e 'imagen'"}), 400

    nombre = datos["nombre"].strip()
    if not nombre:
        return jsonify({"error": "El nombre no puede estar vacio"}), 400

    if usuarios.usuario_existe(nombre):
        return jsonify({"error": f"Ya existe un usuario con el nombre '{nombre}'"}), 409

    ip_cliente = request.remote_addr
    resultado = reconocimiento.registrar_rostro(datos["imagen"], nombre)

    auditoria.registrar_registro_usuario(nombre, resultado["exito"], ip_cliente)
    return jsonify(resultado), 201 if resultado["exito"] else 400


@app.route("/api/usuarios/<nombre>", methods=["DELETE"])
def eliminar(nombre: str):
    """Elimina un usuario registrado por nombre."""
    ip_cliente = request.remote_addr
    resultado = reconocimiento.eliminar_usuario(nombre)

    auditoria.registrar_eliminacion(nombre, resultado["exito"], ip_cliente)
    return jsonify(resultado), 200 if resultado["exito"] else 404


# ─── Rutas de auditoria ──────────────────────────────────────────────────

@app.route("/api/historial", methods=["GET"])
def historial():
    """Devuelve el historial de eventos de auditoria."""
    limite = request.args.get("limite", 50, type=int)
    eventos = auditoria.obtener_historial(limite=limite)
    return jsonify({"eventos": eventos, "total": len(eventos)})


@app.route("/api/estadisticas", methods=["GET"])
def estadisticas():
    """Devuelve estadisticas del sistema."""
    stats = auditoria.obtener_estadisticas()
    stats["usuarios_registrados"] = usuarios.total_usuarios()
    return jsonify(stats)


# ─── Ruta de estado ──────────────────────────────────────────────────────

@app.route("/api/estado", methods=["GET"])
def estado():
    """Verifica que el servidor esta activo."""
    return jsonify({
        "estado": "activo",
        "usuarios_registrados": usuarios.total_usuarios()
    })


if __name__ == "__main__":
    # use_reloader=False evita que Flask reinicie el proceso al detectar cambios
    # lo que causaria que el navegador perciba una recarga de pagina
    app.run(host=HOST, port=PORT, debug=DEBUG, use_reloader=False)
