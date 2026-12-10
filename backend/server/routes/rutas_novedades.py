import json
import re

from flask import Blueprint, current_app, request
from server.core.decoradores import necesita
from server.core.respuestas import error_response, success_response
from server.services.servicios_novedades import (
    guardar_novedad,
    lista_por_fuente,
    obtener_novedades_usuario,
)
from server.services.servicios_sesion import (
    esta_sesion_guardada,
    obtener_usuario,
)

novedades_bp = Blueprint("novedades", __name__)


@novedades_bp.route(
    "/api/prueba/opciones/<string:fuente>",
    methods=["GET"],
)
def opciones_prueba(fuente: str):
    """Lista opciones ficticias; `padre_id` indica sede, persona o ficha."""
    fuentes_permitidas = {
        "sedes",
        "ambientes",
        "fichas",
        "personas_relacionadas",
        "aprendices",
        "competencias",
    }
    if fuente not in fuentes_permitidas:
        return error_response("Fuente de opciones desconocida", 404)

    opciones = lista_por_fuente(fuente, request.args.get("padre_id"))
    if opciones is None:
        return error_response(
            "No hay opciones para el elemento relacionado",
            404,
        )

    return success_response(
        data=opciones,
        message=f"Opciones ficticias de {fuente} obtenidas correctamente",
    )


@novedades_bp.route("/api/mis_novedades", methods=["GET"])
@necesita("autenticarse", esta_sesion_guardada, redireccion="/login")
def mis_novedades():
    usuario = obtener_usuario()
    identi_user = usuario.get("identi_user") if usuario else None
    if not identi_user:
        return error_response("No se encontró el usuario de la sesión", 401)

    try:
        novedades = obtener_novedades_usuario(identi_user)
    except Exception:
        current_app.logger.exception("Error al consultar las novedades del usuario")
        return error_response("No se pudieron consultar tus novedades", 500)

    return success_response(
        data=novedades,
        message="Tus novedades se consultaron correctamente",
    )


@novedades_bp.route("/api/registrar_novedad", methods=["POST"])
@necesita("autenticarse", esta_sesion_guardada, redireccion="/login")
def registrar_novedad():
    usuario = obtener_usuario()

    id_tipo_novedad_form = request.form.get("id_tipo_novedad", "").strip()
    id_categoria_form = request.form.get("id_categoria", "").strip()
    datos_json = request.form.get("datos", "")

    if not re.fullmatch(r"[1-9][0-9]*", id_tipo_novedad_form):
        return error_response("Debes seleccionar un tipo de novedad", 400)
    if id_categoria_form and not re.fullmatch(
        r"[1-9][0-9]*",
        id_categoria_form,
    ):
        return error_response("El ID de la categoría no es válido", 400)

    try:
        datos = json.loads(datos_json)
    except (TypeError, json.JSONDecodeError):
        return error_response(
            "Los datos del formulario no tienen un formato válido", 400
        )
    if not isinstance(datos, dict) or not all(
        isinstance(valor, str)
        or (isinstance(valor, list) and all(isinstance(item, str) for item in valor))
        or (
            isinstance(valor, dict)
            and set(valor) == {"id", "nombre"}
            and isinstance(valor.get("id"), str)
            and bool(valor["id"].strip())
            and isinstance(valor.get("nombre"), str)
            and bool(valor["nombre"].strip())
        )
        for valor in datos.values()
    ):
        return error_response(
            "Los campos del formulario no tienen un formato válido", 400
        )

    # La identidad del autor siempre proviene de la sesión del servidor.
    datos.pop("identi_user", None)
    try:
        id_novedad = guardar_novedad(
            identi_user=usuario.get("identi_user"),
            id_rol=usuario.get("id_rol"),
            id_tipo_novedad=int(id_tipo_novedad_form),
            id_categoria=int(id_categoria_form) if id_categoria_form else None,
            datos=datos,
            archivos=request.files.getlist("soporte"),
        )
    except ValueError as error:
        return error_response(str(error), 400)
    except Exception:
        current_app.logger.exception("Error al registrar la novedad")
        return error_response("No se pudo registrar la novedad", 500)

    if id_novedad is None:
        return error_response(
            "No se pudo validar el usuario o el tipo de novedad seleccionado",
            422,
        )

    return success_response(
        data={"id_novedad": id_novedad},
        message="Novedad registrada correctamente",
        redirigir=f"/{usuario.get('nombre_rol').lower()}/mis_novedades",
        status_code=201,
    )
