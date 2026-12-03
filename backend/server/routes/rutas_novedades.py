from flask import Blueprint, request
from server.services.servicios_novedades import lista_por_fuente
from server.core.respuestas import error_response, success_response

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
