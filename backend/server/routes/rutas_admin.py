from collections import Counter

from flask import Blueprint, current_app

from server.core.database import coleccion_novedades, ejecutar_comando, ejecutar_consulta
from server.core.decoradores import necesita
from server.core.respuestas import error_response, success_response
from server.services.servicios_sesion import (
    esta_sesion_guardada,
    obtener_usuario,
)
from werkzeug.security import generate_password_hash

admin_bp = Blueprint("admin", __name__)


def _referencias(datos, palabra):
    referencias = {}

    def agregar(valor):
        if isinstance(valor, list):
            for elemento in valor:
                agregar(elemento)
        elif isinstance(valor, dict):
            if "id" in valor:
                identificador = str(valor.get("id", "")).strip()
                if identificador:
                    referencias[identificador] = str(valor.get("nombre") or "").strip()
            else:
                for elemento in valor.values():
                    agregar(elemento)
        elif valor is not None and str(valor).strip():
            identificador = str(valor).strip()
            referencias.setdefault(identificador, "")

    for nombre, valor in (datos or {}).items():
        nombre = nombre.lower()
        if nombre.startswith(("id_", "ids_")) and palabra in nombre:
            agregar(valor)
    return referencias


def _top_items(contador, nombres, tipo):
    return [
        {
            "label": nombres.get(identificador) or f"{tipo} {identificador}",
            "value": cantidad,
        }
        for identificador, cantidad in contador.most_common(5)
    ]


def es_administrador():
    usuario = obtener_usuario()
    return bool(usuario and usuario.get("id_rol") == 4)


@admin_bp.route("/api/admin/usuarios", methods=["GET"])
@necesita(
    "una sesión de administrador",
    lambda: esta_sesion_guardada() and es_administrador(),
    redireccion="/login",
)
def listar_usuarios():
    usuarios = ejecutar_consulta(
        """
        SELECT u.identi_user, u.tipo_id_user, u.nombre1_user, u.nombre2_user,
               u.apellido1_user, u.apellido2_user, u.correo_user, u.estado_user,
               r.nombre_rol, a.id_ficha, f.nom_programa
        FROM usuarios u
        LEFT JOIN roles r ON r.id_rol = u.id_rol
        LEFT JOIN aprendices a ON a.identi_user = u.identi_user
        LEFT JOIN fichas f ON f.id_ficha = a.id_ficha
        ORDER BY u.apellido1_user, u.nombre1_user, u.identi_user
        """
    )
    return success_response(
        data=usuarios,
        message="Usuarios consultados correctamente",
    )


@admin_bp.route("/api/admin/resumen", methods=["GET"])
@necesita(
    "una sesión de administrador",
    lambda: esta_sesion_guardada() and es_administrador(),
    redireccion="/login",
)
def resumen_admin():
    try:
        novedades = list(
            coleccion_novedades.find(
                {},
                {
                    "fecha_registro": 1,
                    "tipo_nombre": 1,
                    "autor": 1,
                    "destinatarios": 1,
                    "datos": 1,
                    "estado": 1,
                    "respuestas": 1,
                },
            ).sort("fecha_registro", -1)
        )
        ambientes = ejecutar_consulta(
            "SELECT id_ambiente, nombre_ambiente FROM ambientes"
        )
        fichas = ejecutar_consulta(
            "SELECT id_ficha, nom_programa FROM fichas"
        )
        aprendices = ejecutar_consulta(
            "SELECT identi_user, id_ficha FROM aprendices"
        )
    except Exception:
        current_app.logger.exception("No se pudo consultar el resumen administrativo")
        return error_response("No se pudieron cargar las estadísticas", 500)

    nombre_ambientes = {str(fila["id_ambiente"]): fila["nombre_ambiente"] for fila in ambientes}
    nombre_fichas = {
        str(fila["id_ficha"]): f"{fila['id_ficha']} - {fila['nom_programa']}"
        for fila in fichas
    }
    ficha_aprendiz = {
        str(fila["identi_user"]): str(fila["id_ficha"])
        for fila in aprendices
    }

    sin_leer = 0
    leidas = 0
    respondidas = 0
    por_ambiente = Counter()
    por_instructor = Counter()
    por_ficha = Counter()
    nombre_instructores = {}
    nombres_ambiente_en_novedades = {}
    nombres_ficha_en_novedades = {}

    for novedad in novedades:
        destinatarios = novedad.get("destinatarios") or []
        sin_leer += sum(1 for d in destinatarios if not d.get("leido", False))
        leidas += sum(1 for d in destinatarios if d.get("leido", False))

        respondida = str(novedad.get("estado", "")) == "3" or bool(novedad.get("respuestas"))
        respondidas += int(respondida)

        referencias_ambiente = _referencias(novedad.get("datos"), "ambiente")
        for identificador, nombre in referencias_ambiente.items():
            por_ambiente[identificador] += 1
            if nombre:
                nombres_ambiente_en_novedades[identificador] = nombre

        referencias_ficha = _referencias(novedad.get("datos"), "ficha")
        autor = novedad.get("autor") or {}
        identificacion_autor = str(autor.get("identi_user", ""))
        if str(autor.get("id_rol", "")) == "1":
            ficha_del_aprendiz = ficha_aprendiz.get(identificacion_autor)
            if ficha_del_aprendiz:
                referencias_ficha.setdefault(ficha_del_aprendiz, "")
        for identificador, nombre in referencias_ficha.items():
            por_ficha[identificador] += 1
            if nombre:
                nombres_ficha_en_novedades[identificador] = nombre

        if str(autor.get("id_rol", "")) == "2" and identificacion_autor:
            por_instructor[identificacion_autor] += 1
            nombre_instructores[identificacion_autor] = (
                autor.get("nombre_user") or identificacion_autor
            )

    ultimas = []
    for novedad in novedades[:5]:
        destinatarios = novedad.get("destinatarios") or []
        nombres_destino = [
            d.get("nombre_user") or d.get("identi_user", "")
            for d in destinatarios
        ]
        estado = str(novedad.get("estado", ""))
        if estado == "3" or novedad.get("respuestas"):
            estado = "respondida"
        elif destinatarios and all(d.get("leido", False) for d in destinatarios):
            estado = "leída"
        else:
            estado = "sin leer"
        fecha = novedad.get("fecha_registro")
        ultimas.append(
            {
                "fecha": fecha.strftime("%d/%m/%Y") if hasattr(fecha, "strftime") else str(fecha or "—")[:10],
                "tipo": novedad.get("tipo_nombre") or "Sin tipo",
                "generador": (novedad.get("autor") or {}).get("nombre_user") or "Sin nombre",
                "destinatario": ", ".join(nombres_destino[:2]) or "—",
                "estado": estado,
            }
        )

    datos = {
        "totales": {
            "registradas": len(novedades),
            "sinLeer": sin_leer,
            "leidas": leidas,
            "respondidas": respondidas,
        },
        "porAmbiente": _top_items(
            por_ambiente,
            {**nombre_ambientes, **nombres_ambiente_en_novedades},
            "Ambiente",
        ),
        "porInstructor": _top_items(
            por_instructor, nombre_instructores, "Instructor"
        ),
        "porFicha": _top_items(
            por_ficha,
            {**nombre_fichas, **nombres_ficha_en_novedades},
            "Ficha",
        ),
        "ultimas": ultimas,
    }
    return success_response(
        data=datos,
        message="Estadísticas consultadas correctamente",
    )
@admin_bp.route(
    "/api/admin/usuarios/<string:identificacion>/restablecer-contrasena",
    methods=["POST"],
)
@necesita(
    "una sesión de administrador",
    lambda: esta_sesion_guardada() and es_administrador(),
    redireccion="/login",
)
def restablecer_contrasena_usuario(identificacion):
    usuario = ejecutar_consulta(
        "SELECT identi_user FROM usuarios WHERE identi_user = %s",
        (identificacion,),
        cantidad="one",
    )
    if not usuario:
        return error_response("No encontramos ese usuario", 404)

    ejecutar_comando(
        "UPDATE usuarios SET contrasena_user = %s WHERE identi_user = %s",
        (generate_password_hash("sena001"), identificacion),
    )
    return success_response(message="La contraseña se restableció correctamente")


@admin_bp.route(
    "/api/admin/usuarios/<string:identificacion>/estado",
    methods=["POST"],
)
@necesita(
    "una sesión de administrador",
    lambda: esta_sesion_guardada() and es_administrador(),
    redireccion="/login",
)
def cambiar_estado_aprendiz(identificacion):
    usuario = ejecutar_consulta(
        """UPDATE usuarios
           SET estado_user = NOT estado_user
           WHERE identi_user = %s AND id_rol = 1
           RETURNING estado_user""",
        (identificacion,),
        cantidad="one",
    )
    if not usuario:
        return error_response("No encontramos ese aprendiz", 404)

    return success_response(
        data={"estado_user": usuario["estado_user"]},
        message="El estado del aprendiz se actualizó correctamente",
    )
