from flask import Blueprint, request
from server.core.respuestas import success_response, error_response
from server.core.database import ejecutar_comando, ejecutar_consulta
from server.services.servicios_sesion import guardar_sesion
from werkzeug.security import check_password_hash, generate_password_hash
import hmac

autenticacion_bp = Blueprint("auth", __name__)


@autenticacion_bp.route("/api/login", methods=["POST"])
def login():
    data = request.get_json(silent=True) or {}
    usuario = data.get("usuario")
    contraseña = data.get("contrasena")

    if usuario is None or contraseña is None:
        return error_response("Usuario y contraseña son requeridos", 400)

    datos_usuario = ejecutar_consulta(
        """SELECT u.contrasena_user, u.estado_user, u.id_rol, r.nombre_rol
        FROM usuarios u
        JOIN roles r ON r.id_rol = u.id_rol
        WHERE identi_user = %s""",
        (usuario,),
        cantidad="one",
    )
    if datos_usuario is None:
        return error_response("Usuario o contraseña incorrectos", 401)

    contrasena_guardada = datos_usuario.get("contrasena_user")
    if contrasena_guardada.startswith(("scrypt:", "pbkdf2:")):
        contrasena_valida = check_password_hash(contrasena_guardada, contraseña)
    else:
        contrasena_valida = hmac.compare_digest(str(contrasena_guardada), str(contraseña))
        if contrasena_valida:
            ejecutar_comando(
                "UPDATE usuarios SET contrasena_user = %s WHERE identi_user = %s",
                (generate_password_hash(str(contraseña)), usuario),
            )

    if not contrasena_valida:
        return error_response("Usuario o contraseña incorrectos", 401)
    if not datos_usuario.get("estado_user"):
        return error_response("El usuario no está activo", 401)

    guardar_sesion(usuario)
    return success_response(
        message="Usuario autenticado",
        redirigir=f"/{datos_usuario.get("nombre_rol").lower()}/inicio",
    )
