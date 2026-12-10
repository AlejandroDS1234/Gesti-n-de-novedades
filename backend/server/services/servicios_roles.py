from server.core.database import ejecutar_consulta
from server.services.servicios_sesion import obtener_usuario
from server.services.servicios_usuarios import unir_nombre_usuario


def tipo_novedades_rol_service(id_rol: int):
    return ejecutar_consulta(
        """
    SELECT tp.id_tipo_novedad, tp.nom_novedad FROM tipo_novedad tp
    JOIN tipo_novedad_roles tnr ON tnr.id_tipo_novedad = tp.id_tipo_novedad
    WHERE tnr.id_rol = %s
    """,
        (id_rol,),
    )


def adaptar_nombre_datos_usuarios(datos: list):
    mapeo = {"identi_user": "id"}
    return [
        unir_nombre_usuario({mapeo.get(k, k): v for k, v in item.items()})
        for item in datos
    ]


def obtener_instructores():
    usuario = obtener_usuario()
    return ejecutar_consulta(
        """SELECT u.identi_user, u.nombre1_user, u.nombre2_user,
        u.apellido1_user, u.apellido2_user FROM usuarios u
        JOIN instructores i
        ON i.identi_user = u.identi_user
        WHERE i.identi_user <> %s """,
        (usuario.get("identi_user"),),
    )


def obtener_coordinadores_instructor(identi_user: str):
    """Devuelve los coordinadores asociados al instructor en la base de datos."""
    filas = ejecutar_consulta(
        """
        SELECT DISTINCT c.identi_user
        FROM instructores i
        JOIN coordinadores c
          ON c.identi_user = i.id_coordinador::text
        WHERE i.identi_user = %s
        """,
        (identi_user,),
    )
    return [fila["identi_user"] for fila in filas]


def obtener_instructores_aprendiz(identi_user: str):
    """Devuelve los instructores que tienen asignada la ficha del aprendiz."""
    filas = ejecutar_consulta(
        """
        SELECT DISTINCT inf.identi_user
        FROM aprendices a
        JOIN instructores_fichas inf
          ON inf.id_ficha = a.id_ficha
        JOIN instructores i
          ON i.identi_user = inf.identi_user
        WHERE a.identi_user = %s
        """,
        (identi_user,),
    )
    return [fila["identi_user"] for fila in filas]


def obtener_aprendices_ficha(id_ficha: str):
    return ejecutar_consulta(
        """SELECT u.identi_user, u.nombre1_user, u.nombre2_user,
        u.apellido1_user, u.apellido2_user FROM usuarios u
        JOIN aprendices a
        ON a.identi_user = u.identi_user
        WHERE a.id_ficha = %s """,
        (id_ficha,),
    )
