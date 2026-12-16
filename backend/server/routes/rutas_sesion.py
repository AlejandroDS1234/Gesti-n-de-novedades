from flask import Blueprint, request, session
from server.core.respuestas import success_response, error_response
from server.core.database import ejecutar_comando, ejecutar_consulta
from werkzeug.security import generate_password_hash
from server.services.servicios_sesion import (
    esta_sesion_guardada,
    obtener_usuario,
    cerrar_sesion,
)
from server.core.decoradores import necesita
from server.core.permisos import permisos_de_usuario

sesion_bp = Blueprint("session", __name__)


@sesion_bp.route("/api/sesion", methods=["POST", "GET"])
@necesita("autenticarse", esta_sesion_guardada, redireccion="/login")
def sesion():
    datos_solicitados = request.get_json(silent=True) or ["identi_user"]
    usuario = obtener_usuario()
    verificar_datos_validos = any(
        dt
        not in [
            "identi_user",
            "tipo_id_user",
            "nombre1_user",
            "nombre2_user",
            "apellido1_user",
            "apellido2_user",
            "fecha_naci_user",
            "genero_user",
            "correo_user",
            "estado_user",
            "id_rol",
            "nombre_rol",
            "permisos",
        ]
        for dt in datos_solicitados
    )
    if verificar_datos_validos:
        return error_response("Solicitud inválida", 400)
    usuario_filtrado = {dt: usuario[dt] for dt in datos_solicitados if dt != "permisos"}
    if "permisos" in datos_solicitados:
        usuario_filtrado["permisos"] = permisos_de_usuario(usuario)
    print("usuario filtrado", usuario_filtrado, "datos solicitados", datos_solicitados)
    return success_response(usuario_filtrado, 200)


@sesion_bp.route("/api/cerrar_sesion", methods=["POST"])
@necesita("autenticarse", esta_sesion_guardada, redireccion="/login")
def cerrar_sesion_route():
    cerrar_sesion()
    return success_response(
        message="Sesión cerrada correctamente",
        status_code=200,
        redirigir="/login",
    )


@sesion_bp.route("/api/perfil", methods=["GET"])
@necesita("autenticarse", esta_sesion_guardada, redireccion="/login")
def perfil_usuario():
    """Devuelve los datos adicionales del usuario según su rol."""
    usuario = obtener_usuario()
    if usuario is None:
        return error_response("No se encontró el usuario de la sesión", 404)

    identificacion = usuario["identi_user"]
    rol = (usuario.get("nombre_rol") or "").strip().lower()
    informacion_rol = {}

    if rol == "aprendiz":
        ficha = ejecutar_consulta(
            """SELECT f.id_ficha, f.nom_programa
               FROM aprendices a
               INNER JOIN fichas f ON f.id_ficha = a.id_ficha
               WHERE a.identi_user = %s""",
            (identificacion,),
            cantidad="one",
        )
        informacion_rol = {"ficha": ficha}

    elif rol == "instructor":
        fichas = ejecutar_consulta(
            """SELECT f.id_ficha, f.nom_programa, c.id_competencia, c.nom_competencia
               FROM instructores_fichas inf
               INNER JOIN fichas f ON f.id_ficha = inf.id_ficha
               INNER JOIN competencias c ON c.id_competencia = inf.id_competencia
               WHERE inf.identi_user = %s
               ORDER BY f.id_ficha, c.nom_competencia""",
            (identificacion,),
        )
        instructor = ejecutar_consulta(
            """SELECT i.tipo_vinculacion, i.id_area, a.nom_area
               FROM instructores i
               LEFT JOIN areas a ON a.id_area = i.id_area
               WHERE i.identi_user = %s""",
            (identificacion,),
            cantidad="one",
        )
        informacion_rol = {
            "fichas": fichas,
            "tipo_vinculacion": (
                instructor.get("tipo_vinculacion") if instructor else None
            ),
            "area": (
                {"id_area": instructor["id_area"], "nom_area": instructor["nom_area"]}
                if instructor and instructor["id_area"]
                else None
            ),
        }

    elif rol == "coordinador":
        area = ejecutar_consulta(
            """SELECT ar.id_area, ar.nom_area
               FROM coordinadores co
               INNER JOIN areas ar ON ar.id_area = co.id_area
               WHERE co.identi_user = %s""",
            (identificacion,),
            cantidad="one",
        )
        informacion_rol = {"area": area}

    return success_response(
        data={"rol": usuario.get("nombre_rol"), "informacion_rol": informacion_rol},
        message="Información adicional del perfil consultada correctamente",
    )


@sesion_bp.route("/api/contrasena/cambiar", methods=["POST"])
@necesita("una sesión activa", esta_sesion_guardada, redireccion="/login")
def cambiar_contrasena():
    datos = request.get_json(silent=True) or {}
    nueva = datos.get("contrasena")
    if not isinstance(nueva, str) or len(nueva) < 8:
        return error_response("La contraseña debe tener al menos 8 caracteres", 400)

    ejecutar_comando(
        "UPDATE usuarios SET contrasena_user = %s WHERE identi_user = %s",
        (generate_password_hash(nueva), session["identificacion"]),
    )
    return success_response(message="La contraseña se cambió correctamente")
