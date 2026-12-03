from server.services.servicios_sedes_ambientes import (
    obtener_sedes,
    obtener_ambientes_sede,
    adaptar_nombre_datos_sedes,
    adaptar_nombre_datos_ambientes,
)
from server.services.servicios_fichas import (
    adaptar_nombre_datos_fichas,
    obtener_fichas_instructor,
    unir_nombre_codigo_fichas,
)
from server.services.servicios_competencias import (
    obtener_competencias,
    adaptar_nombre_datos_competencias,
)
from server.services.servicios_roles import (
    obtener_instructores,
    obtener_aprendices_ficha,
    adaptar_nombre_datos_usuarios,
)


def lista_por_fuente(fuente: str, padre_id: str | None):
    if fuente == "sedes":
        return adaptar_nombre_datos_sedes(obtener_sedes())

    if fuente == "ambientes":
        return adaptar_nombre_datos_ambientes(obtener_ambientes_sede(padre_id))

    if fuente == "personas_relacionadas":
        return adaptar_nombre_datos_usuarios(obtener_instructores())

    if fuente == "fichas":
        return adaptar_nombre_datos_fichas(
            unir_nombre_codigo_fichas(
                obtener_fichas_instructor(padre_id),
            )
        )

    if fuente == "aprendices":
        return adaptar_nombre_datos_usuarios(
            obtener_aprendices_ficha(padre_id),
        )

    if fuente == "competencias":
        return adaptar_nombre_datos_competencias(obtener_competencias())

    return None
