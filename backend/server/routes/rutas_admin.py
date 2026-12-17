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
from server.core.seguridad import asegurar_hash_contrasena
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


def _sin_area(tipo):
    consultas = {
        "coordinadores": """SELECT u.identi_user AS id,
                                      CONCAT_WS(' ', u.nombre1_user, u.nombre2_user, u.apellido1_user, u.apellido2_user) AS nombre
                               FROM usuarios u
                               LEFT JOIN coordinadores co ON co.identi_user = u.identi_user
                               LEFT JOIN areas a ON a.id_area = co.id_area
                               WHERE u.id_rol = 3 AND (co.identi_user IS NULL OR a.id_area IS NULL)
                               ORDER BY nombre""",
        "instructores": """SELECT i.identi_user AS id,
                                    CONCAT_WS(' ', u.nombre1_user, u.nombre2_user, u.apellido1_user, u.apellido2_user) AS nombre
                             FROM instructores i
                             JOIN usuarios u ON u.identi_user = i.identi_user
                             LEFT JOIN areas a ON a.id_area = i.id_area
                             WHERE a.id_area IS NULL
                             ORDER BY nombre""",
    }
    return [
        {"id": str(fila["id"]), "nombre": fila["nombre"]}
        for fila in ejecutar_consulta(consultas[tipo])
    ]


def _instructores_sin_coordinador():
    filas = ejecutar_consulta(
        """SELECT i.identi_user AS id,
                  CONCAT_WS(' ', u.nombre1_user, u.nombre2_user, u.apellido1_user, u.apellido2_user) AS nombre
           FROM instructores i
           JOIN usuarios u ON u.identi_user = i.identi_user
           LEFT JOIN coordinadores co ON co.identi_user = i.id_coordinador
           WHERE co.identi_user IS NULL
           ORDER BY nombre"""
    )
    return [{"id": str(fila["id"]), "nombre": fila["nombre"]} for fila in filas]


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
        datos = {
            "duplicados": obtener_inconsistencias(),
            "coordinadores_sin_area": _sin_area("coordinadores"),
            "instructores_sin_area": _sin_area("instructores"),
            "instructores_sin_coordinador": _instructores_sin_coordinador(),
            "aprendices_sin_ficha": ejecutar_consulta(
                """SELECT u.identi_user AS id,
                          CONCAT_WS(' ', u.nombre1_user, u.nombre2_user,
                                    u.apellido1_user, u.apellido2_user) AS nombre
                   FROM usuarios u
                   LEFT JOIN aprendices a ON a.identi_user = u.identi_user
                   LEFT JOIN fichas f ON f.id_ficha = a.id_ficha
                   WHERE u.id_rol = 1 AND (a.identi_user IS NULL OR f.id_ficha IS NULL)
                   ORDER BY nombre"""),
            "areas": ejecutar_consulta("SELECT id_area, nom_area FROM areas ORDER BY nom_area"),
            "fichas": ejecutar_consulta("SELECT id_ficha, nom_programa FROM fichas ORDER BY id_ficha"),
            "coordinadores": ejecutar_consulta(
                """SELECT co.identi_user, CONCAT_WS(' ', u.nombre1_user, u.apellido1_user) AS nombre
                   FROM coordinadores co JOIN usuarios u ON u.identi_user = co.identi_user
                   ORDER BY nombre"""
            ),
        }
    except Exception:
        current_app.logger.exception("No se pudieron revisar las inconsistencias de carga")
        return error_response("No se pudieron revisar las inconsistencias", 500)
    return success_response(data=datos, message="Inconsistencias consultadas correctamente")


@admin_bp.route("/api/admin/fichas", methods=["GET"])
@_proteger_admin
def listar_fichas_admin():
    fichas = ejecutar_consulta(
        "SELECT id_ficha, nom_programa FROM fichas ORDER BY id_ficha"
    )
    return success_response(data=fichas, message="Fichas consultadas correctamente")


@admin_bp.route("/api/admin/aprendices", methods=["POST"])
@_proteger_admin
def registrar_aprendiz_admin():
    datos = request.get_json(silent=True) or {}
    campos = {
        "documento": str(datos.get("documento", "")).strip(),
        "tipo_id": str(datos.get("tipoDoc", "")).strip(),
        "nombre": str(datos.get("nombres", "")).strip(),
        "apellido": str(datos.get("apellidos", "")).strip(),
        "fecha": str(datos.get("fechaNacimiento", "")).strip(),
        "genero": str(datos.get("genero", "")).strip().lower(),
        "correo": str(datos.get("correo", "")).strip(),
        "ficha": str(datos.get("ficha", "")).strip(),
    }
    if not all(campos.values()):
        return error_response("Completa todos los campos obligatorios", 400)
    if campos["tipo_id"] not in ("CC", "TI", "CE"):
        return error_response("Tipo de documento no válido", 400)
    if campos["genero"] not in ("masculino", "femenino", "otro"):
        return error_response("Selecciona un género válido", 400)
    if not campos["documento"].isdigit() or not 5 <= len(campos["documento"]) <= 12:
        return error_response("El documento debe tener entre 5 y 12 números", 400)
    if "@" not in campos["correo"] or "." not in campos["correo"].rsplit("@", 1)[-1]:
        return error_response("El correo no tiene un formato válido", 400)
    ficha = ejecutar_consulta(
        "SELECT id_ficha FROM fichas WHERE id_ficha = %s", (campos["ficha"],), cantidad="one"
    )
    if not ficha:
        return error_response("La ficha seleccionada no existe", 400)
    if ejecutar_consulta(
        "SELECT 1 FROM usuarios WHERE identi_user = %s OR lower(btrim(correo_user)) = lower(btrim(%s)) LIMIT 1",
        (campos["documento"], campos["correo"]), cantidad="one",
    ):
        return error_response("Ya existe un usuario con ese documento o correo", 409)

    nombres = campos["nombre"].split(maxsplit=1)
    apellidos = campos["apellido"].split(maxsplit=1)
    try:
        ejecutar_transaccion([
            ("""INSERT INTO usuarios (
                   identi_user, tipo_id_user, nombre1_user, nombre2_user,
                   apellido1_user, apellido2_user,
                   fecha_naci_user, genero_user, correo_user, contrasena_user,
                   estado_user, id_rol
               ) VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, TRUE, 1)""",
             (campos["documento"], campos["tipo_id"], nombres[0],
              nombres[1] if len(nombres) > 1 else None, apellidos[0],
              apellidos[1] if len(apellidos) > 1 else None, campos["fecha"], campos["genero"],
              campos["correo"], asegurar_hash_contrasena("sena001"))),
            ("INSERT INTO aprendices (identi_user, id_ficha) VALUES (%s, %s)",
             (campos["documento"], campos["ficha"])),
        ])
    except Exception:
        current_app.logger.exception("No se pudo registrar el aprendiz desde administración")
        return error_response("No se pudo registrar el aprendiz; revisa los datos e inténtalo de nuevo", 409)
    return success_response(
        data={"identi_user": campos["documento"]},
        message="Aprendiz registrado correctamente. Su contraseña inicial es sena001.",
    )


@admin_bp.route("/api/admin/inconsistencias/asignar-ficha", methods=["POST"])
@_proteger_admin
def asignar_ficha_aprendiz_inconsistencia():
    datos = request.get_json(silent=True) or {}
    identificacion = str(datos.get("id", "")).strip()
    id_ficha = str(datos.get("id_ficha", "")).strip()
    if not identificacion or not id_ficha:
        return error_response("Selecciona un aprendiz y una ficha", 400)
    aprendiz = ejecutar_consulta(
        "SELECT identi_user FROM usuarios WHERE identi_user = %s AND id_rol = 1",
        (identificacion,), cantidad="one",
    )
    if not aprendiz:
        return error_response("No encontramos ese aprendiz", 404)
    if not ejecutar_consulta("SELECT 1 FROM fichas WHERE id_ficha = %s", (id_ficha,), cantidad="one"):
        return error_response("La ficha seleccionada no existe", 400)
    ejecutar_comando(
        """INSERT INTO aprendices (identi_user, id_ficha) VALUES (%s, %s)
           ON CONFLICT (identi_user) DO UPDATE SET id_ficha = EXCLUDED.id_ficha""",
        (identificacion, id_ficha),
    )
    return success_response(message="Ficha asignada correctamente")


@admin_bp.route("/api/admin/inconsistencias/asignar-area", methods=["POST"])
@_proteger_admin
def asignar_area_inconsistencia():
    datos = request.get_json(silent=True) or {}
    tipo = datos.get("tipo")
    identificacion = str(datos.get("id", "")).strip()
    try:
        id_area = int(datos.get("id_area"))
    except (TypeError, ValueError):
        return error_response("Selecciona un área", 400)
    if tipo not in ("coordinadores", "instructores") or not identificacion:
        return error_response("Registro inválido", 400)
    if not ejecutar_consulta("SELECT 1 FROM areas WHERE id_area = %s", (id_area,), cantidad="one"):
        return error_response("El área seleccionada no existe", 400)

    if tipo == "coordinadores":
        resultado = ejecutar_consulta(
            """INSERT INTO coordinadores (identi_user, id_area)
               SELECT identi_user, %s FROM usuarios WHERE identi_user = %s AND id_rol = 3
               ON CONFLICT (identi_user) DO UPDATE SET id_area = EXCLUDED.id_area
               RETURNING identi_user""",
            (id_area, identificacion),
            cantidad="one",
        )
    else:
        resultado = ejecutar_consulta(
            "UPDATE instructores SET id_area = %s WHERE identi_user = %s RETURNING identi_user",
            (id_area, identificacion),
            cantidad="one",
        )
    if not resultado:
        return error_response("No encontramos ese registro", 404)
    return success_response(message="Área asignada correctamente")


@admin_bp.route("/api/admin/inconsistencias/coordinadores/<string:identificacion>", methods=["DELETE"])
@_proteger_admin
def eliminar_coordinador_sin_area(identificacion):
    coordinador = ejecutar_consulta(
        """SELECT u.identi_user FROM usuarios u
           LEFT JOIN coordinadores co ON co.identi_user = u.identi_user
           LEFT JOIN areas a ON a.id_area = co.id_area
           WHERE u.identi_user = %s AND u.id_rol = 3
             AND (co.identi_user IS NULL OR a.id_area IS NULL)""",
        (identificacion,),
        cantidad="one",
    )
    if not coordinador:
        return error_response("Ese coordinador ya tiene área o no existe", 404)

    novedades = ejecutar_consulta(
        "SELECT 1 FROM novedades WHERE usuarios = %s LIMIT 1",
        (identificacion,),
        cantidad="one",
    )
    if novedades:
        return error_response("No se puede eliminar porque tiene novedades históricas en el sistema", 409)

    try:
        ejecutar_transaccion(
            [
                ("UPDATE instructores SET id_coordinador = NULL WHERE id_coordinador = %s", (identificacion,)),
                ("DELETE FROM coordinadores WHERE identi_user = %s", (identificacion,)),
                ("DELETE FROM usuarios WHERE identi_user = %s AND id_rol = 3", (identificacion,)),
            ]
        )
    except Exception:
        current_app.logger.exception("No se pudo eliminar el coordinador sin área")
        return error_response("No se pudo eliminar el coordinador", 409)
    return success_response(message="Coordinador eliminado; sus instructores quedaron pendientes de reasignación")


@admin_bp.route("/api/admin/inconsistencias/asignar-coordinador", methods=["POST"])
@_proteger_admin
def asignar_coordinador_inconsistencia():
    datos = request.get_json(silent=True) or {}
    identificacion = str(datos.get("id", "")).strip()
    id_coordinador = str(datos.get("id_coordinador", "")).strip()
    if not identificacion or not id_coordinador:
        return error_response("Selecciona un instructor y un coordinador", 400)
    if not ejecutar_consulta(
        "SELECT 1 FROM coordinadores WHERE identi_user = %s", (id_coordinador,), cantidad="one"
    ):
        return error_response("El coordinador seleccionado no existe", 400)
    resultado = ejecutar_consulta(
        "UPDATE instructores SET id_coordinador = %s WHERE identi_user = %s RETURNING identi_user",
        (id_coordinador, identificacion),
        cantidad="one",
    )
    if not resultado:
        return error_response("No encontramos ese instructor", 404)
    return success_response(message="Coordinador asociado correctamente")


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


@admin_bp.route("/api/admin/usuarios/<string:identificacion>", methods=["DELETE"])
@_proteger_admin
def eliminar_usuario(identificacion):
    usuario = ejecutar_consulta(
        "SELECT identi_user, id_rol FROM usuarios WHERE identi_user = %s",
        (identificacion,), cantidad="one",
    )
    if not usuario:
        return error_response("No encontramos ese usuario", 404)

    sesion = obtener_usuario()
    if sesion and str(sesion["identi_user"]) == identificacion:
        return error_response("No puedes eliminar la cuenta con la que tienes la sesión abierta", 409)
    if usuario["id_rol"] == 4 and ejecutar_consulta(
        "SELECT COUNT(*) AS total FROM usuarios WHERE id_rol = 4", cantidad="one"
    )["total"] <= 1:
        return error_response("No se puede eliminar el último administrador", 409)
    if ejecutar_consulta(
        "SELECT 1 FROM novedades WHERE usuarios = %s LIMIT 1",
        (identificacion,), cantidad="one",
    ):
        return error_response("La cuenta tiene novedades históricas; se conservó para proteger esos reportes", 409)

    try:
        ejecutar_transaccion([
            ("DELETE FROM instructores_fichas WHERE identi_user = %s", (identificacion,)),
            ("UPDATE instructores SET id_coordinador = NULL WHERE id_coordinador = %s", (identificacion,)),
            ("DELETE FROM aprendices WHERE identi_user = %s", (identificacion,)),
            ("DELETE FROM coordinadores WHERE identi_user = %s", (identificacion,)),
            ("DELETE FROM instructores WHERE identi_user = %s", (identificacion,)),
            ("DELETE FROM usuarios WHERE identi_user = %s", (identificacion,)),
        ])
    except Exception:
        current_app.logger.exception("No se pudo eliminar el usuario")
        return error_response("No se pudo eliminar el usuario porque tiene información relacionada", 409)
    return success_response(message="Usuario eliminado correctamente")


@admin_bp.route("/api/admin/instructores", methods=["GET"])
@_proteger_admin
def listar_instructores_admin():
    instructores = ejecutar_consulta(
        """SELECT u.identi_user, u.nombre1_user, u.apellido1_user, i.tipo_vinculacion,
                  i.id_area, a.nom_area, i.id_coordinador,
                  CONCAT_WS(' ', co_u.nombre1_user, co_u.apellido1_user) AS nombre_coordinador
           FROM instructores i JOIN usuarios u ON u.identi_user = i.identi_user
           LEFT JOIN areas a ON a.id_area = i.id_area
           LEFT JOIN usuarios co_u ON co_u.identi_user = i.id_coordinador
           ORDER BY u.apellido1_user, u.nombre1_user"""
    )
    asignaciones = ejecutar_consulta(
        """SELECT inf.identi_user, inf.id_ficha, f.nom_programa,
                  inf.id_competencia, c.nom_competencia
           FROM instructores_fichas inf
           JOIN fichas f ON f.id_ficha = inf.id_ficha
           JOIN competencias c ON c.id_competencia = inf.id_competencia
           ORDER BY inf.identi_user, f.id_ficha, c.nom_competencia"""
    )
    return success_response(data={
        "instructores": instructores,
        "asignaciones": asignaciones,
        "areas": ejecutar_consulta("SELECT id_area, nom_area FROM areas ORDER BY nom_area"),
        "fichas": ejecutar_consulta("SELECT id_ficha, nom_programa FROM fichas ORDER BY id_ficha"),
        "competencias": ejecutar_consulta("SELECT id_competencia, nom_competencia FROM competencias ORDER BY nom_competencia"),
        "coordinadores": ejecutar_consulta(
            """SELECT co.identi_user,
                      CONCAT_WS(' ', u.nombre1_user, u.apellido1_user) AS nombre
               FROM coordinadores co JOIN usuarios u ON u.identi_user = co.identi_user
               ORDER BY nombre"""
        ),
    }, message="Instructores y opciones consultados correctamente")


@admin_bp.route("/api/admin/instructores", methods=["POST"])
@_proteger_admin
def registrar_instructor_admin():
    datos = request.get_json(silent=True) or {}
    campos = {
        "documento": str(datos.get("documento", "")).strip(),
        "tipo_id": str(datos.get("tipoIdentificacion", "")).strip(),
        "nombre": str(datos.get("nombre", "")).strip(),
        "apellido": str(datos.get("apellido", "")).strip(),
        "fecha": str(datos.get("fechanacimiento", "")).strip(),
        "genero": str(datos.get("genero", "")).strip(),
        "correo": str(datos.get("correo", "")).strip(),
        "contrasena": str(datos.get("contrasena", "")),
        "vinculacion": str(datos.get("tipo_vinculacion", "")).strip(),
    }
    if not all(campos.values()):
        return error_response("Completa los campos obligatorios del instructor", 400)
    try:
        id_area = int(datos.get("id_area"))
    except (TypeError, ValueError):
        return error_response("Selecciona el área del instructor", 400)
    id_coordinador = str(datos.get("id_coordinador", "")).strip()
    if not id_coordinador:
        return error_response("Selecciona un coordinador", 400)
    if not ejecutar_consulta("SELECT 1 FROM areas WHERE id_area = %s", (id_area,), cantidad="one"):
        return error_response("El área seleccionada no existe", 400)
    if not ejecutar_consulta("SELECT 1 FROM coordinadores WHERE identi_user = %s", (id_coordinador,), cantidad="one"):
        return error_response("El coordinador seleccionado no existe", 400)
    if ejecutar_consulta(
        "SELECT 1 FROM usuarios WHERE lower(btrim(correo_user)) = lower(btrim(%s)) OR identi_user = %s LIMIT 1",
        (campos["correo"], campos["documento"]), cantidad="one",
    ):
        return error_response("Ya existe un usuario con ese correo o documento", 409)
    try:
        ejecutar_transaccion([
            ("""INSERT INTO usuarios (
                   identi_user, tipo_id_user, nombre1_user, nombre2_user,
                   apellido1_user, apellido2_user, fecha_naci_user, genero_user,
                   correo_user, contrasena_user, estado_user, id_rol
               ) VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, TRUE, 2)""",
             (campos["documento"], campos["tipo_id"], campos["nombre"],
              str(datos.get("nombre2", "")).strip() or None, campos["apellido"],
              str(datos.get("apellido2", "")).strip() or None, campos["fecha"],
              campos["genero"], campos["correo"], asegurar_hash_contrasena(campos["contrasena"]))),
            ("""INSERT INTO instructores (identi_user, tipo_vinculacion, id_coordinador, id_area)
               VALUES (%s, %s, %s, %s)""",
             (campos["documento"], campos["vinculacion"], id_coordinador, id_area)),
        ])
    except Exception:
        current_app.logger.exception("No se pudo registrar el instructor desde administración")
        return error_response("No se pudo registrar. Verifica que el documento no esté registrado y los datos sean válidos", 409)
    return success_response(message="Instructor registrado y asociado correctamente")


@admin_bp.route("/api/admin/instructores/asignar", methods=["POST"])
@_proteger_admin
def asignar_ficha_instructor_admin():
    datos = request.get_json(silent=True) or {}
    identificacion = str(datos.get("identi_user", "")).strip()
    id_ficha = str(datos.get("id_ficha", "")).strip()
    seleccionadas = datos.get("competencias", [])
    if not isinstance(seleccionadas, list):
        return error_response("Las competencias seleccionadas no son válidas", 400)
    competencias = list(dict.fromkeys(str(valor).strip() for valor in seleccionadas if str(valor).strip()))
    if not identificacion or not id_ficha or not competencias:
        return error_response("Selecciona un instructor, una ficha y al menos una competencia", 400)
    if not ejecutar_consulta("SELECT 1 FROM instructores WHERE identi_user = %s", (identificacion,), cantidad="one"):
        return error_response("El instructor no existe", 404)
    if not ejecutar_consulta("SELECT 1 FROM fichas WHERE id_ficha = %s", (id_ficha,), cantidad="one"):
        return error_response("La ficha seleccionada no existe", 400)
    validas = ejecutar_consulta(
        "SELECT id_competencia FROM competencias WHERE id_competencia = ANY(%s)",
        (competencias,),
    )
    if len(validas) != len(competencias):
        return error_response("Una o más competencias seleccionadas no existen", 400)
    try:
        ejecutar_transaccion([
            ("""INSERT INTO instructores_fichas (identi_user, id_ficha, id_competencia)
               VALUES (%s, %s, %s) ON CONFLICT DO NOTHING""",
             (identificacion, id_ficha, id_competencia))
            for id_competencia in competencias
        ])
    except Exception:
        current_app.logger.exception("No se pudo asignar la ficha al instructor")
        return error_response("No se pudo guardar la asignación", 500)
    return success_response(message="Ficha y competencias asignadas correctamente")


@admin_bp.route("/api/admin/instructores/coordinador", methods=["POST"])
@_proteger_admin
def cambiar_coordinador_instructor_admin():
    datos = request.get_json(silent=True) or {}
    identificacion = str(datos.get("identi_user", "")).strip()
    coordinador = str(datos.get("id_coordinador", "")).strip()
    if not identificacion or not coordinador:
        return error_response("Selecciona un instructor y un coordinador", 400)
    if not ejecutar_consulta("SELECT 1 FROM coordinadores WHERE identi_user = %s", (coordinador,), cantidad="one"):
        return error_response("El coordinador seleccionado no existe", 400)
    actualizado = ejecutar_consulta(
        "UPDATE instructores SET id_coordinador = %s WHERE identi_user = %s RETURNING identi_user",
        (coordinador, identificacion), cantidad="one",
    )
    if not actualizado:
        return error_response("No encontramos ese instructor", 404)
    return success_response(message="Coordinador asociado correctamente")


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
               r.nombre_rol, a.id_ficha, f.nom_programa, ar.nom_area
        FROM usuarios u
        LEFT JOIN roles r ON r.id_rol = u.id_rol
        LEFT JOIN aprendices a ON a.identi_user = u.identi_user
        LEFT JOIN fichas f ON f.id_ficha = a.id_ficha
        LEFT JOIN coordinadores co ON co.identi_user = u.identi_user
        LEFT JOIN areas ar ON ar.id_area = co.id_area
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
