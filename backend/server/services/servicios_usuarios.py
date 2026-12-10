from server.core.database import ejecutar_consulta


def unir_nombre_usuario(usuario: dict):
    partes = [
        usuario.get("nombre1_user"),
        usuario.get("nombre2_user"),
        usuario.get("apellido1_user"),
        usuario.get("apellido2_user"),
    ]
    usuario["nombre"] = " ".join(p.strip() for p in partes if p)
    return usuario


def obtener_usuario_por_id(identi_user):
    return ejecutar_consulta(
        """SELECT * FROM usuarios WHERE identi_user = %s""",
        (str(identi_user),),
        "one",
    )


def existe_usuario(identi_user):
    resultado = ejecutar_consulta(
        """SELECT identi_user FROM usuarios WHERE identi_user = %s
        """,
        (str(identi_user),),
        "one",
    )
    return resultado is not None
