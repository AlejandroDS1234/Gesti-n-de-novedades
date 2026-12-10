from flask import Blueprint

from server.core.database import ejecutar_consulta
from server.core.decoradores import necesita
from server.core.respuestas import success_response
from server.services.servicios_sesion import (
    esta_sesion_guardada,
    obtener_usuario,
)

admin_bp = Blueprint("admin", __name__)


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
