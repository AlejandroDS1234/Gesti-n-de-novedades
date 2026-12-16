import json
import mimetypes
import re

from flask import Blueprint, current_app, request, send_file
from server.core.decoradores import necesita
from server.core.permisos import (
    PERMISO_NOVEDADES_CREAR,
    PERMISO_NOVEDADES_RESPONDER,
    PERMISO_NOVEDADES_VER_PROPIAS,
    PERMISO_NOVEDADES_VER_RECIBIDAS,
    PERMISO_NOVEDADES_RECIBIDAS_VER_PENDIENTES,
    PERMISO_RESPUESTAS_VER_PENDIENTES,
    usuario_tiene_permiso,
)
from server.core.respuestas import error_response, success_response
from server.services.servicios_novedades import (
    guardar_novedad,
    lista_por_fuente,
    obtener_novedades_usuario,
    obtener_novedad_usuario,
    obtener_lecturas_novedad_usuario,
    obtener_novedades_recibidas,
    contar_novedades_no_leidas,
    contar_respuestas_no_leidas,
    obtener_resumen_inicio,
    obtener_novedad_recibida,
    obtener_soporte_novedad_usuario,
    obtener_soporte_novedad_recibida,
    marcar_como_leida,
    agregar_respuesta,
    marcar_respuestas_como_leidas,
)
from server.services.servicios_archivos import Tamano_maximo_peticion
from server.services.servicios_sesion import (
    esta_sesion_guardada,
    obtener_usuario,
)

novedades_bp = Blueprint("novedades", __name__)


def _rechazo_por_permiso(usuario, permiso):
    if usuario_tiene_permiso(usuario, permiso):
        return None
    return error_response("No tienes permiso para consultar estas novedades", 403)


@novedades_bp.route("/api/inicio/resumen", methods=["GET"])
@necesita("autenticarse", esta_sesion_guardada, redireccion="/login")
def resumen_inicio():
    usuario = obtener_usuario()
    identi_user = usuario.get("identi_user") if usuario else None
    if not identi_user:
        return error_response("No se encontrÃ³ el usuario de la sesiÃ³n", 401)

    incluir_propias = usuario_tiene_permiso(
        usuario, PERMISO_NOVEDADES_VER_PROPIAS
    )
    incluir_recibidas = usuario_tiene_permiso(
        usuario, PERMISO_NOVEDADES_VER_RECIBIDAS
    )
    if not incluir_propias and not incluir_recibidas:
        return error_response("No tienes permiso para consultar el inicio", 403)

    try:
        resumen = obtener_resumen_inicio(
            identi_user,
            incluir_propias=incluir_propias,
            incluir_recibidas=incluir_recibidas,
        )
    except Exception:
        current_app.logger.exception("Error al consultar el resumen de inicio")
        return error_response("No se pudo cargar el resumen de inicio", 500)

    return success_response(
        data=resumen,
        message="El resumen de inicio se consultÃ³ correctamente",
    )


def _es_opcion_serializada(valor):
    return (
        isinstance(valor, dict)
        and set(valor) == {"id", "nombre"}
        and isinstance(valor.get("id"), str)
        and bool(valor["id"].strip())
        and isinstance(valor.get("nombre"), str)
        and bool(valor["nombre"].strip())
    )


def _dato_novedad_valido(valor):
    if isinstance(valor, str):
        return True
    if isinstance(valor, list):
        return all(isinstance(item, str) for item in valor) or all(
            _es_opcion_serializada(item) for item in valor
        )
    return _es_opcion_serializada(valor)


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
    rechazo = _rechazo_por_permiso(usuario, PERMISO_NOVEDADES_VER_PROPIAS)
    if rechazo:
        return rechazo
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


@novedades_bp.route(
    "/api/mis_novedades/respuestas/no_leidas/contador",
    methods=["GET"],
)
@necesita("autenticarse", esta_sesion_guardada, redireccion="/login")
def contador_respuestas_no_leidas():
    usuario = obtener_usuario()
    rechazo = _rechazo_por_permiso(usuario, PERMISO_RESPUESTAS_VER_PENDIENTES)
    if rechazo:
        return rechazo
    identi_user = usuario.get("identi_user") if usuario else None
    if not identi_user:
        return error_response("No se encontró el usuario de la sesión", 401)

    try:
        cantidad = contar_respuestas_no_leidas(identi_user)
    except Exception:
        current_app.logger.exception("Error al contar las respuestas no leídas")
        return error_response("No se pudo consultar el contador de respuestas", 500)

    return success_response(
        data={"cantidad": cantidad},
        message="El contador de respuestas nuevas se consultó correctamente",
    )


@novedades_bp.route(
    "/api/mis_novedades/<string:id_novedad>/respuestas/leidas",
    methods=["POST"],
)
@necesita("autenticarse", esta_sesion_guardada, redireccion="/login")
def marcar_respuestas_novedad_leidas(id_novedad):
    usuario = obtener_usuario()
    rechazo = _rechazo_por_permiso(usuario, PERMISO_RESPUESTAS_VER_PENDIENTES)
    if rechazo:
        return rechazo
    identi_user = usuario.get("identi_user") if usuario else None
    if not identi_user:
        return error_response("No se encontró el usuario de la sesión", 401)

    try:
        resultado = marcar_respuestas_como_leidas(id_novedad, identi_user)
    except Exception:
        current_app.logger.exception("Error al marcar respuestas como leídas")
        return error_response("No se pudieron marcar las respuestas como leídas", 500)

    if resultado is None:
        return error_response("La novedad no existe o no pertenece a este usuario", 404)

    return success_response(
        data={"leidas": True, "actualizadas": resultado},
        message="Las respuestas pendientes se marcaron como leídas",
    )


@novedades_bp.route("/api/mis_novedades/<string:id_novedad>", methods=["GET"])
@necesita("autenticarse", esta_sesion_guardada, redireccion="/login")
def detalle_novedad_usuario(id_novedad):
    usuario = obtener_usuario()
    rechazo = _rechazo_por_permiso(usuario, PERMISO_NOVEDADES_VER_PROPIAS)
    if rechazo:
        return rechazo
    identi_user = usuario.get("identi_user") if usuario else None
    if not identi_user:
        return error_response("No se encontró el usuario de la sesión", 401)

    try:
        novedad = obtener_novedad_usuario(id_novedad, identi_user)
    except Exception:
        current_app.logger.exception(
            "Error al consultar el detalle de una novedad propia"
        )
        return error_response("No se pudo consultar la novedad", 500)

    if novedad is None:
        return error_response(
            "La novedad no existe o no fue registrada por este usuario", 404
        )

    return success_response(
        data=novedad,
        message="El detalle de tu novedad se consultó correctamente",
    )


@novedades_bp.route(
    "/api/mis_novedades/<string:id_novedad>/lecturas",
    methods=["GET"],
)
@necesita("autenticarse", esta_sesion_guardada, redireccion="/login")
def lecturas_novedad_usuario(id_novedad):
    usuario = obtener_usuario()
    rechazo = _rechazo_por_permiso(usuario, PERMISO_NOVEDADES_VER_PROPIAS)
    if rechazo:
        return rechazo
    identi_user = usuario.get("identi_user") if usuario else None
    if not identi_user:
        return error_response("No se encontró el usuario de la sesión", 401)

    try:
        lecturas = obtener_lecturas_novedad_usuario(id_novedad, identi_user)
    except Exception:
        current_app.logger.exception(
            "Error al consultar las lecturas de una novedad propia"
        )
        return error_response("No se pudieron consultar las lecturas", 500)

    if lecturas is None:
        return error_response(
            "La novedad no existe o no fue registrada por este usuario", 404
        )

    return success_response(
        data=lecturas,
        message="Las lecturas de tu novedad se consultaron correctamente",
    )


@novedades_bp.route("/api/novedades_recibidas", methods=["GET"])
@necesita("autenticarse", esta_sesion_guardada, redireccion="/login")
def novedades_recibidas():
    usuario = obtener_usuario()
    rechazo = _rechazo_por_permiso(usuario, PERMISO_NOVEDADES_VER_RECIBIDAS)
    if rechazo:
        return rechazo
    identi_user = usuario.get("identi_user") if usuario else None
    if not identi_user:
        return error_response("No se encontró el usuario de la sesión", 401)

    try:
        novedades = obtener_novedades_recibidas(identi_user)
    except Exception:
        current_app.logger.exception("Error al consultar las novedades recibidas")
        return error_response("No se pudieron consultar las novedades recibidas", 500)

    return success_response(
        data=novedades,
        message="Las novedades recibidas se consultaron correctamente",
    )


@novedades_bp.route(
    "/api/novedades_recibidas/no_leidas/contador",
    methods=["GET"],
)
@necesita("autenticarse", esta_sesion_guardada, redireccion="/login")
def contador_novedades_no_leidas():
    usuario = obtener_usuario()
    rechazo = _rechazo_por_permiso(
        usuario, PERMISO_NOVEDADES_RECIBIDAS_VER_PENDIENTES
    )
    if rechazo:
        return rechazo
    identi_user = usuario.get("identi_user") if usuario else None
    if not identi_user:
        return error_response("No se encontró el usuario de la sesión", 401)

    try:
        cantidad = contar_novedades_no_leidas(identi_user)
    except Exception:
        current_app.logger.exception("Error al contar las novedades no leídas")
        return error_response("No se pudo consultar el contador de novedades", 500)

    return success_response(
        data={"cantidad": cantidad},
        message="El contador de novedades no leídas se consultó correctamente",
    )


@novedades_bp.route("/api/novedades/<string:id_novedad>/leida", methods=["POST"])
@necesita("autenticarse", esta_sesion_guardada, redireccion="/login")
def marcar_novedad_leida(id_novedad):
    usuario = obtener_usuario()
    rechazo = _rechazo_por_permiso(usuario, PERMISO_NOVEDADES_VER_RECIBIDAS)
    if rechazo:
        return rechazo
    identi_user = usuario.get("identi_user") if usuario else None
    if not identi_user:
        return error_response("No se encontró el usuario de la sesión", 401)

    try:
        resultado = marcar_como_leida(id_novedad, identi_user)
    except Exception:
        current_app.logger.exception("Error al marcar la novedad como leída")
        return error_response("No se pudo marcar la novedad como leída", 500)

    if resultado is None:
        return error_response(
            "La novedad no existe o no fue recibida por este usuario",
            404,
        )

    return success_response(
        data={"leida": True, "actualizada": resultado},
        message=(
            "Novedad marcada como leída"
            if resultado
            else "La novedad ya estaba marcada como leída"
        ),
    )


@novedades_bp.route("/api/novedades/<string:id_novedad>", methods=["GET"])
@necesita("autenticarse", esta_sesion_guardada, redireccion="/login")
def detalle_novedad_recibida(id_novedad):
    usuario = obtener_usuario()
    rechazo = _rechazo_por_permiso(usuario, PERMISO_NOVEDADES_VER_RECIBIDAS)
    if rechazo:
        return rechazo
    identi_user = usuario.get("identi_user") if usuario else None
    if not identi_user:
        return error_response("No se encontró el usuario de la sesión", 401)

    try:
        novedad = obtener_novedad_recibida(id_novedad, identi_user)
    except Exception:
        current_app.logger.exception("Error al consultar el detalle de la novedad")
        return error_response("No se pudo consultar la novedad", 500)

    if novedad is None:
        return error_response(
            "La novedad no existe o no fue recibida por este usuario", 404
        )

    return success_response(
        data=novedad,
        message="El detalle de la novedad se consultó correctamente",
    )


@novedades_bp.route(
    "/api/novedades/<string:id_novedad>/respuestas",
    methods=["POST"],
)
@necesita("autenticarse", esta_sesion_guardada, redireccion="/login")
def responder_novedad(id_novedad):
    usuario = obtener_usuario()
    if not usuario or not usuario.get("identi_user"):
        return error_response("No se encontró el usuario de la sesión", 401)

    if not usuario_tiene_permiso(usuario, PERMISO_NOVEDADES_RESPONDER):
        return error_response("No tienes permiso para responder novedades", 403)

    cuerpo = request.get_json(silent=True)
    if not isinstance(cuerpo, dict):
        return error_response("El cuerpo de la respuesta debe ser un objeto JSON", 400)
    mensaje = cuerpo.get("mensaje")
    if not isinstance(mensaje, str) or not mensaje.strip():
        return error_response("Escribe el mensaje de la respuesta", 400)
    mensaje = mensaje.strip()
    if len(mensaje) > 5000:
        return error_response("La respuesta no puede superar 5000 caracteres", 400)

    try:
        guardada = agregar_respuesta(
            id_novedad=id_novedad,
            identi_user=usuario.get("identi_user"),
            mensaje=mensaje,
            id_rol=usuario.get("id_rol"),
        )
    except ValueError as error:
        return error_response(str(error), 400)
    except Exception:
        current_app.logger.exception("Error al guardar la respuesta de una novedad")
        return error_response("No se pudo guardar la respuesta", 500)

    if not guardada:
        return error_response(
            "La novedad no existe o no eres uno de sus destinatarios",
            404,
        )

    return success_response(
        data={"respondida": True},
        message="Respuesta enviada al aprendiz",
        status_code=201,
    )


@novedades_bp.route(
    "/api/novedades/<string:id_novedad>/soportes/<string:nombre_guardado>",
    methods=["GET"],
)
@necesita("autenticarse", esta_sesion_guardada, redireccion="/login")
def descargar_soporte_novedad_recibida(id_novedad, nombre_guardado):
    usuario = obtener_usuario()
    rechazo = _rechazo_por_permiso(usuario, PERMISO_NOVEDADES_VER_RECIBIDAS)
    if rechazo:
        return rechazo
    identi_user = usuario.get("identi_user") if usuario else None
    if not identi_user:
        return error_response("No se encontró el usuario de la sesión", 401)

    try:
        soporte = obtener_soporte_novedad_recibida(
            id_novedad,
            identi_user,
            nombre_guardado,
        )
    except Exception:
        current_app.logger.exception("Error al buscar el soporte de la novedad")
        return error_response("No se pudo obtener el archivo", 500)

    if soporte is None:
        return error_response(
            "El archivo no existe o no tienes permiso para verlo", 404
        )

    nombre_original = soporte.get("nombre_original") or "soporte"
    tipo_mime = mimetypes.guess_type(nombre_original)[0] or "application/octet-stream"
    puede_previsualizar = tipo_mime == "application/pdf" or tipo_mime.startswith(
        "image/"
    )
    previsualizar = request.args.get("preview") == "1" and puede_previsualizar

    try:
        respuesta = send_file(
            soporte["ruta"],
            mimetype=tipo_mime,
            as_attachment=not previsualizar,
            download_name=nombre_original,
            conditional=True,
        )
    except OSError:
        current_app.logger.exception("Error al enviar el soporte de la novedad")
        return error_response("No se pudo leer el archivo", 404)

    respuesta.headers["X-Content-Type-Options"] = "nosniff"
    respuesta.headers["Cache-Control"] = "private, no-store"
    return respuesta


@novedades_bp.route(
    "/api/mis_novedades/<string:id_novedad>/soportes/<string:nombre_guardado>",
    methods=["GET"],
)
@necesita("autenticarse", esta_sesion_guardada, redireccion="/login")
def descargar_soporte_novedad_usuario(id_novedad, nombre_guardado):
    usuario = obtener_usuario()
    rechazo = _rechazo_por_permiso(usuario, PERMISO_NOVEDADES_VER_PROPIAS)
    if rechazo:
        return rechazo
    identi_user = usuario.get("identi_user") if usuario else None
    if not identi_user:
        return error_response("No se encontró el usuario de la sesión", 401)

    try:
        soporte = obtener_soporte_novedad_usuario(
            id_novedad,
            identi_user,
            nombre_guardado,
        )
    except Exception:
        current_app.logger.exception("Error al buscar el soporte de una novedad propia")
        return error_response("No se pudo obtener el archivo", 500)

    if soporte is None:
        return error_response(
            "El archivo no existe o no tienes permiso para verlo", 404
        )

    nombre_original = soporte.get("nombre_original") or "soporte"
    tipo_mime = mimetypes.guess_type(nombre_original)[0] or "application/octet-stream"
    puede_previsualizar = tipo_mime == "application/pdf" or tipo_mime.startswith(
        "image/"
    )
    previsualizar = request.args.get("preview") == "1" and puede_previsualizar

    try:
        respuesta = send_file(
            soporte["ruta"],
            mimetype=tipo_mime,
            as_attachment=not previsualizar,
            download_name=nombre_original,
            conditional=True,
        )
    except OSError:
        current_app.logger.exception("Error al enviar el soporte de una novedad propia")
        return error_response("No se pudo leer el archivo", 404)

    respuesta.headers["X-Content-Type-Options"] = "nosniff"
    respuesta.headers["Cache-Control"] = "private, no-store"
    return respuesta


@novedades_bp.route("/api/registrar_novedad", methods=["POST"])
@necesita("autenticarse", esta_sesion_guardada, redireccion="/login")
def registrar_novedad():
    usuario = obtener_usuario()
    if not usuario_tiene_permiso(usuario, PERMISO_NOVEDADES_CREAR):
        return error_response("No tienes permiso para registrar novedades", 403)

    if request.content_length and request.content_length > Tamano_maximo_peticion:
        return error_response(
            "La solicitud supera el limite total de 16 MB",
            413,
        )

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
        _dato_novedad_valido(valor) for valor in datos.values()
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
