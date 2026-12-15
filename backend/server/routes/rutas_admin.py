from collections import Counter

from flask import Blueprint, current_app, request

from server.core.database import (
    coleccion_novedades,
    ejecutar_comando,
    ejecutar_consulta,
    ejecutar_transaccion,
)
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


def _proteger_admin(funcion):
    return necesita(
        "una sesión de administrador",
        lambda: esta_sesion_guardada() and es_administrador(),
        redireccion="/login",
    )(funcion)


def _grupos_duplicados(tipo):
    consultas = {
        "usuarios": (
            """SELECT identi_user AS id,
                      CONCAT_WS(' ', nombre1_user, nombre2_user, apellido1_user, apellido2_user) AS nombre,
                      correo_user AS detalle
               FROM usuarios WHERE BTRIM(COALESCE(correo_user, '')) <> ''""",
            lambda fila: fila["detalle"].strip().casefold(),
            "Correo electrónico repetido",
        ),
        "areas": (
            "SELECT id_area AS id, nom_area AS nombre, nom_area AS detalle FROM areas",
            lambda fila: fila["nombre"].strip().casefold(),
            "Nombre de área repetido",
        ),
        "sedes": (
            """SELECT s.id_sede AS id, s.nombre_sede AS nombre,
                      CONCAT_WS(' · ', s.direccion, c.nombre_ciudad) AS detalle,
                      s.direccion, COALESCE(s.id_ciudad, '') AS id_ciudad
               FROM sedes s LEFT JOIN ciudades c ON c.id_ciudad = s.id_ciudad""",
            lambda fila: (fila["nombre"].strip().casefold(), fila["direccion"].strip().casefold(), fila["id_ciudad"]),
            "Mismo nombre, dirección y ciudad",
        ),
        "ambientes": (
            """SELECT a.id_ambiente AS id, a.nombre_ambiente AS nombre, s.nombre_sede AS detalle,
                      a.id_sede
               FROM ambientes a JOIN sedes s ON s.id_sede = a.id_sede""",
            lambda fila: (fila["nombre"].strip().casefold(), fila["id_sede"]),
            "Mismo nombre de ambiente en la misma sede",
        ),
    }
    consulta, obtener_clave, criterio = consultas[tipo]
    grupos = {}
    for fila in ejecutar_consulta(consulta):
        clave = obtener_clave(fila)
        grupos.setdefault(clave, []).append(
            {"id": str(fila["id"]), "nombre": fila["nombre"], "detalle": fila["detalle"]}
        )
    return [
        {"tipo": tipo, "criterio": criterio, "registros": registros}
        for registros in grupos.values()
        if len(registros) > 1
    ]


def obtener_inconsistencias():
    return [
        grupo
        for tipo in ("usuarios", "areas", "sedes", "ambientes")
        for grupo in _grupos_duplicados(tipo)
    ]


@admin_bp.route("/api/admin/dependencias", methods=["GET"])
@_proteger_admin
def listar_dependencias():
    return success_response(
        data={
            "areas": ejecutar_consulta("SELECT id_area, nom_area FROM areas ORDER BY nom_area"),
            "sedes": ejecutar_consulta("SELECT id_sede, nombre_sede, direccion, id_ciudad FROM sedes ORDER BY nombre_sede"),
            "ambientes": ejecutar_consulta(
                """SELECT a.id_ambiente, a.nombre_ambiente, a.id_sede, s.nombre_sede
                   FROM ambientes a JOIN sedes s ON s.id_sede = a.id_sede
                   ORDER BY s.nombre_sede, a.nombre_ambiente"""
            ),
            "ciudades": ejecutar_consulta("SELECT id_ciudad, nombre_ciudad FROM ciudades ORDER BY nombre_ciudad"),
        },
        message="Dependencias consultadas correctamente",
    )


@admin_bp.route("/api/admin/inconsistencias", methods=["GET"])
@_proteger_admin
def listar_inconsistencias():
    try:
        datos = obtener_inconsistencias()
    except Exception:
        current_app.logger.exception("No se pudieron revisar las inconsistencias de carga")
        return error_response("No se pudieron revisar las inconsistencias", 500)
    return success_response(data=datos, message="Inconsistencias consultadas correctamente")


@admin_bp.route("/api/admin/inconsistencias/<string:tipo>/eliminar", methods=["POST"])
@_proteger_admin
def eliminar_duplicados(tipo):
    tablas = {
        "usuarios": ("usuarios", "identi_user"),
        "areas": ("areas", "id_area"),
        "sedes": ("sedes", "id_sede"),
        "ambientes": ("ambientes", "id_ambiente"),
    }
    if tipo not in tablas:
        return error_response("Tipo de registro desconocido", 404)

    ids = list(dict.fromkeys(str(valor).strip() for valor in (request.get_json(silent=True) or {}).get("ids", []) if str(valor).strip()))
    if not ids:
        return error_response("Selecciona al menos un registro", 400)

    grupos = _grupos_duplicados(tipo)
    grupos_seleccionados = [
        grupo for grupo in grupos
        if set(ids).issubset({registro["id"] for registro in grupo["registros"]})
    ]
    if not grupos_seleccionados:
        return error_response("Los registros ya no forman parte de un grupo duplicado", 409)

    if tipo in ("usuarios", "areas", "sedes"):
        consultas_referencias = {
            "usuarios": """SELECT EXISTS(SELECT 1 FROM aprendices WHERE identi_user = %s)
                               OR EXISTS(SELECT 1 FROM coordinadores WHERE identi_user = %s)
                               OR EXISTS(SELECT 1 FROM instructores WHERE identi_user = %s)
                               OR EXISTS(SELECT 1 FROM instructores_fichas WHERE identi_user = %s)
                               OR EXISTS(SELECT 1 FROM novedades WHERE usuarios = %s) AS usado""",
            "areas": "SELECT EXISTS(SELECT 1 FROM coordinadores WHERE id_area = %s) AS usado",
            "sedes": "SELECT EXISTS(SELECT 1 FROM ambientes WHERE id_sede = %s) AS usado",
        }
        for identificador in ids:
            parametro = int(identificador) if tipo in ("areas", "sedes") else identificador
            parametros = (parametro,) * (5 if tipo == "usuarios" else 1)
            referencias = ejecutar_consulta(consultas_referencias[tipo], parametros, cantidad="one")
            if referencias and referencias["usado"]:
                return error_response(
                    "No se pueden eliminar todos los seleccionados: alguno tiene registros relacionados. Quita esa selección e inténtalo de nuevo.",
                    409,
                )

    tabla, columna = tablas[tipo]
    consultas = [
        (f"DELETE FROM {tabla} WHERE {columna} = %s", (int(valor) if tipo in ("areas", "sedes") else valor,))
        for valor in ids
    ]
    try:
        ejecutar_transaccion(consultas)
    except Exception:
        current_app.logger.exception("No se pudieron eliminar los registros duplicados")
        return error_response("No se pudieron eliminar los registros seleccionados", 409)
    return success_response(message=f"Se eliminaron {len(ids)} registros seleccionados")


@admin_bp.route("/api/admin/dependencias/areas", methods=["POST"])
@_proteger_admin
def crear_area():
    nombre = (request.get_json(silent=True) or {}).get("nombre", "").strip()
    if not nombre:
        return error_response("Escribe el nombre del área", 400)
    try:
        ejecutar_comando(
            "INSERT INTO areas (id_area, nom_area) VALUES ((SELECT COALESCE(MAX(id_area), 0) + 1 FROM areas), %s)",
            (nombre,),
        )
    except Exception:
        current_app.logger.exception("No se pudo registrar el área")
        return error_response("No se pudo registrar el área", 400)
    return success_response(message="Área registrada correctamente")


@admin_bp.route("/api/admin/dependencias/areas/<int:id_area>", methods=["DELETE"])
@_proteger_admin
def eliminar_area(id_area):
    referencias = ejecutar_consulta("SELECT 1 FROM coordinadores WHERE id_area = %s LIMIT 1", (id_area,), cantidad="one")
    if referencias:
        return error_response("No se puede eliminar: hay coordinadores asociados a esta área", 409)
    ejecutar_comando("DELETE FROM areas WHERE id_area = %s", (id_area,))
    return success_response(message="Área eliminada correctamente")


@admin_bp.route("/api/admin/dependencias/sedes", methods=["POST"])
@_proteger_admin
def crear_sede():
    datos = request.get_json(silent=True) or {}
    nombre = str(datos.get("nombre", "")).strip()
    direccion = str(datos.get("direccion", "")).strip()
    ciudad = str(datos.get("id_ciudad", "")).strip()
    if not nombre or not direccion or not ciudad:
        return error_response("Completa el nombre, la dirección y la ciudad", 400)
    try:
        ejecutar_comando(
            "INSERT INTO sedes (id_sede, nombre_sede, direccion, id_ciudad) VALUES ((SELECT COALESCE(MAX(id_sede), 0) + 1 FROM sedes), %s, %s, %s)",
            (nombre, direccion, ciudad),
        )
    except Exception:
        current_app.logger.exception("No se pudo registrar la sede")
        return error_response("No se pudo registrar la sede; verifica que la ciudad exista", 400)
    return success_response(message="Sede registrada correctamente")


@admin_bp.route("/api/admin/dependencias/sedes/<int:id_sede>", methods=["DELETE"])
@_proteger_admin
def eliminar_sede(id_sede):
    referencias = ejecutar_consulta("SELECT 1 FROM ambientes WHERE id_sede = %s LIMIT 1", (id_sede,), cantidad="one")
    if referencias:
        return error_response("No se puede eliminar: primero elimina sus ambientes", 409)
    ejecutar_comando("DELETE FROM sedes WHERE id_sede = %s", (id_sede,))
    return success_response(message="Sede eliminada correctamente")


@admin_bp.route("/api/admin/dependencias/ambientes", methods=["POST"])
@_proteger_admin
def crear_ambiente():
    datos = request.get_json(silent=True) or {}
    identificador = str(datos.get("id", "")).strip()
    nombre = str(datos.get("nombre", "")).strip()
    try:
        id_sede = int(datos.get("id_sede"))
    except (TypeError, ValueError):
        return error_response("Selecciona una sede", 400)
    if not identificador or not nombre:
        return error_response("Completa el código y el nombre del ambiente", 400)
    try:
        ejecutar_comando(
            "INSERT INTO ambientes (id_ambiente, nombre_ambiente, id_sede) VALUES (%s, %s, %s)",
            (identificador, nombre, id_sede),
        )
    except Exception:
        current_app.logger.exception("No se pudo registrar el ambiente")
        return error_response("No se pudo registrar el ambiente; verifica que el código no esté repetido", 400)
    return success_response(message="Ambiente registrado correctamente")


@admin_bp.route("/api/admin/dependencias/ambientes/<string:id_ambiente>", methods=["DELETE"])
@_proteger_admin
def eliminar_ambiente(id_ambiente):
    ejecutar_comando("DELETE FROM ambientes WHERE id_ambiente = %s", (id_ambiente,))
    return success_response(message="Ambiente eliminado correctamente")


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
