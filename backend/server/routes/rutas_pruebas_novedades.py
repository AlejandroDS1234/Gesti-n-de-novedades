"""Rutas de solo lectura con datos ficticios para probar los formularios."""

from flask import Blueprint, request
from server.services.servicios_sedes_ambientes import (
    obtener_sedes,
    obtener_ambientes_sede,
    adaptar_nombre_datos_sedes,
    adaptar_nombre_datos_ambientes,
)
from server.core.respuestas import error_response, success_response

pruebas_novedades_bp = Blueprint("pruebas_novedades", __name__)

# Opciones ficticias: estas personas de ejemplo tienen rol de instructor.
_PERSONAS = [
    {
        "id_persona": "9001",
        "nombre": "Ana García (prueba)",
        "fichas": [
            {"id": "2445001", "nombre": "2445001 · Biotecnología"},
            {"id": "2445002", "nombre": "2445002 · Procesos industriales"},
        ],
    },
    {
        "id_persona": "9002",
        "nombre": "Luis Pérez (prueba)",
        "fichas": [
            {"id": "2556001", "nombre": "2556001 · Agroindustria"},
        ],
    },
    {
        "id_persona": "9003",
        "nombre": "Marta Díaz (prueba)",
        "fichas": [
            {"id": "2667001", "nombre": "2667001 · Control de calidad"},
            {"id": "2667002", "nombre": "2667002 · Procesamiento"},
        ],
    },
]

_APRENDICES_POR_FICHA = {
    "2445001": [
        {"id": "10001", "nombre": "Aprendiz de prueba 1"},
        {"id": "10002", "nombre": "Aprendiz de prueba 2"},
        {"id": "10001", "nombre": "Aprendiz de prueba 1"},
        {"id": "10002", "nombre": "Aprendiz de prueba 2"},
        {"id": "10001", "nombre": "Aprendiz de prueba 1"},
        {"id": "10002", "nombre": "Aprendiz de prueba 2"},
        {"id": "10001", "nombre": "Aprendiz de prueba 1"},
        {"id": "10002", "nombre": "Aprendiz de prueba 2"},
        {"id": "10001", "nombre": "Aprendiz de prueba 1"},
        {"id": "10002", "nombre": "Aprendiz de prueba 2"},
        {"id": "10001", "nombre": "Aprendiz de prueba 1"},
        {"id": "10002", "nombre": "Aprendiz de prueba 2"},
        {"id": "10001", "nombre": "Aprendiz de prueba 1"},
        {"id": "10002", "nombre": "Aprendiz de prueba 2"},
        {"id": "10001", "nombre": "Aprendiz de prueba 1"},
        {"id": "10002", "nombre": "Aprendiz de prueba 2"},
        {"id": "10001", "nombre": "Aprendiz de prueba 1"},
        {"id": "10002", "nombre": "Aprendiz de prueba 2"},
        {"id": "10001", "nombre": "Aprendiz de prueba 1"},
        {"id": "10002", "nombre": "Aprendiz de prueba 2"},
        {"id": "10001", "nombre": "Aprendiz de prueba 1"},
        {"id": "10002", "nombre": "Aprendiz de prueba 2"},
        {"id": "10001", "nombre": "Aprendiz de prueba 1"},
        {"id": "10002", "nombre": "Aprendiz de prueba 2"},
    ],
    "2445002": [
        {"id": "10003", "nombre": "Aprendiz de prueba 3"},
        {"id": "10004", "nombre": "Aprendiz de prueba 4"},
    ],
    "2556001": [
        {"id": "10005", "nombre": "Aprendiz de prueba 5"},
    ],
    "2667001": [
        {"id": "10006", "nombre": "Aprendiz de prueba 6"},
        {"id": "10007", "nombre": "Aprendiz de prueba 7"},
    ],
    "2667002": [
        {"id": "10008", "nombre": "Aprendiz de prueba 8"},
    ],
}

_PLATAFORMAS = [
    {"id": "1", "nombre": "Plataforma LMS"},
    {"id": "2", "nombre": "Sistema de información institucional"},
    {"id": "3", "nombre": "Internet / conectividad"},
]


def _buscar_persona(id_persona: str | None):
    return next(
        (
            persona
            for persona in _PERSONAS
            if persona["id_persona"] == id_persona
        ),
        None,
    )


def _lista_por_fuente(fuente: str, padre_id: str | None):
    if fuente == "sedes":
        return adaptar_nombre_datos_sedes(obtener_sedes())

    if fuente == "ambientes":
        return adaptar_nombre_datos_ambientes(obtener_ambientes_sede(padre_id))

    if fuente == "personas_relacionadas":
        return [
            {"id": persona["id_persona"], "nombre": persona["nombre"]}
            for persona in _PERSONAS
            if persona["id_persona"] != padre_id
        ]

    if fuente == "fichas":
        persona = _buscar_persona(padre_id)
        if persona:
            return persona["fichas"]
        # La persona autenticada no necesariamente está entre los datos ficticios.
        # En ese caso se muestran fichas de ejemplo para mantener operativo el formulario.
        return [
            ficha
            for persona_ejemplo in _PERSONAS
            for ficha in persona_ejemplo["fichas"]
        ] if padre_id else None

    if fuente == "aprendices":
        return _APRENDICES_POR_FICHA.get(padre_id or "")

    if fuente == "plataformas":
        return _PLATAFORMAS

    return None


@pruebas_novedades_bp.route("/api/prueba/opciones/<string:fuente>", methods=["GET"])
def opciones_prueba(fuente: str):
    """Lista opciones ficticias; `padre_id` indica sede, persona o ficha."""
    fuentes_permitidas = {
        "sedes",
        "ambientes",
        "fichas",
        "personas_relacionadas",
        "aprendices",
        "plataformas",
    }
    if fuente not in fuentes_permitidas:
        return error_response("Fuente de opciones desconocida", 404)

    opciones = _lista_por_fuente(fuente, request.args.get("padre_id"))
    if opciones is None:
        return error_response("No hay opciones para el elemento relacionado", 404)

    return success_response(
        data=opciones,
        message=f"Opciones ficticias de {fuente} obtenidas correctamente",
    )
