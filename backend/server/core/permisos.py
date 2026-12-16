"""Catálogo central de roles y permisos de la aplicación."""

ROL_APRENDIZ = 1
ROL_INSTRUCTOR = 2
ROL_COORDINADOR = 3
ROL_ADMINISTRADOR = 4

PERMISO_NOTIFICACIONES_VER = "notificaciones.ver"
PERMISO_NOVEDADES_CREAR = "novedades.crear"
PERMISO_NOVEDADES_VER_PROPIAS = "novedades.ver_propias"
PERMISO_NOVEDADES_VER_RECIBIDAS = "novedades.ver_recibidas"
PERMISO_NOVEDADES_RESPONDER = "novedades.responder"
PERMISO_RESPUESTAS_VER_PENDIENTES = "respuestas.ver_pendientes"
PERMISO_NOVEDADES_RECIBIDAS_VER_PENDIENTES = "novedades_recibidas.ver_pendientes"

# Esta tabla es la fuente de verdad para autorizaciones por rol.
# Para habilitar un rol nuevo en estas acciones, se agrega aquí su id y permisos.
_PERMISOS_POR_ROL = {
    ROL_APRENDIZ: frozenset(
        {
            PERMISO_NOTIFICACIONES_VER,
            PERMISO_NOVEDADES_CREAR,
            PERMISO_NOVEDADES_VER_PROPIAS,
            PERMISO_RESPUESTAS_VER_PENDIENTES,
        }
    ),
    ROL_INSTRUCTOR: frozenset(
        {
            PERMISO_NOTIFICACIONES_VER,
            PERMISO_NOVEDADES_CREAR,
            PERMISO_NOVEDADES_VER_PROPIAS,
            PERMISO_NOVEDADES_VER_RECIBIDAS,
            PERMISO_NOVEDADES_RESPONDER,
            PERMISO_RESPUESTAS_VER_PENDIENTES,
            PERMISO_NOVEDADES_RECIBIDAS_VER_PENDIENTES,
        }
    ),
    ROL_COORDINADOR: frozenset(
        {
            PERMISO_NOTIFICACIONES_VER,
            PERMISO_NOVEDADES_VER_RECIBIDAS,
            PERMISO_NOVEDADES_RESPONDER,
            PERMISO_NOVEDADES_RECIBIDAS_VER_PENDIENTES,
        }
    ),
    ROL_ADMINISTRADOR: frozenset(),
}


def _id_rol(valor):
    try:
        return int(valor)
    except (TypeError, ValueError):
        return None


def permisos_de_rol(id_rol):
    """Devuelve los códigos de permiso asignados a un id de rol."""
    return sorted(_PERMISOS_POR_ROL.get(_id_rol(id_rol), ()))


def permisos_de_usuario(usuario):
    """Devuelve los permisos efectivos de un registro de usuario de sesión."""
    if not usuario:
        return []
    return permisos_de_rol(usuario.get("id_rol"))


def rol_tiene_permiso(id_rol, permiso):
    """Comprueba permisos en servicios que reciben el id de rol directamente."""
    return permiso in _PERMISOS_POR_ROL.get(_id_rol(id_rol), ())


def usuario_tiene_permiso(usuario, permiso):
    """Comprueba una capacidad para rutas que ya cargaron el usuario de sesión."""
    if not usuario:
        return False
    return rol_tiene_permiso(usuario.get("id_rol"), permiso)
