from server.core.database import ejecutar_consulta


def unir_nombre_codigo_fichas(datos: list):
    for item in datos:
        item["nom_programa"] = f"{item['id_ficha']} - {item['nom_programa']}"
    return datos


def adaptar_nombre_datos_fichas(datos: list):
    mapeo = {"nom_programa": "nombre", "id_ficha": "id"}
    lista_adaptada = [{mapeo.get(k, k): v for k, v in item.items()} for item in datos]
    return lista_adaptada


def obtener_fichas_instructor(id_instructor):
    fichas = ejecutar_consulta(
        """
        SELECT f.id_ficha, f.nom_programa
        FROM fichas f
        JOIN instructores_fichas i
        ON i.id_ficha = f.id_ficha
        WHERE i.identi_user = %s
    """,
        (id_instructor,),
    )
    return fichas
