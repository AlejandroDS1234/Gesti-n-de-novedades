from server.core.database import ejecutar_consulta


def adaptar_nombre_datos_sedes(datos: list):
    mapeo = {"nombre_sede": "nombre", "id_sede": "id"}
    lista_adaptada = [{mapeo.get(k, k): v for k, v in item.items()} for item in datos]
    return lista_adaptada


def adaptar_nombre_datos_ambientes(datos: list):
    mapeo = {"nombre_ambiente": "nombre", "id_ambiente": "id"}
    lista_adaptada = [{mapeo.get(k, k): v for k, v in item.items()} for item in datos]
    return lista_adaptada


def obtener_sedes():
    sedes = ejecutar_consulta("""SELECT id_sede,nombre_sede
           FROM sedes
        """)
    return sedes


def obtener_ambientes_sede(id_sede: int):
    ambientes = ejecutar_consulta(
        """
        SELECT nombre_ambiente, id_ambiente FROM ambientes
        WHERE id_sede = %s
    """,
        (id_sede,),
    )
    return ambientes
