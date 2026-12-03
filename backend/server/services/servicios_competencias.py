from server.core.database import ejecutar_consulta


def adaptar_nombre_datos_competencias(datos: list):
    mapeo = {"nom_competencia": "nombre", "id_competencia": "id"}
    lista_adaptada = [{mapeo.get(k, k): v for k, v in item.items()} for item in datos]
    return lista_adaptada


def obtener_competencias():
    competencias = ejecutar_consulta("""
        SELECT id_competencia, nom_competencia
        FROM competencias
    """)
    return competencias
