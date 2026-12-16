from datetime import datetime
import os
import uuid
from pymongo import DESCENDING
from bson import ObjectId
from bson.errors import InvalidId
from server.core.permisos import (
    PERMISO_NOVEDADES_RESPONDER,
    ROL_APRENDIZ,
    ROL_INSTRUCTOR,
    rol_tiene_permiso,
)
from server.core.database import coleccion_novedades, ejecutar_consulta
from server.services.servicios_archivos import (
    CARPETA_SOPORTES,
    guardar_archivo_soporte,
    eliminar_soporte,
    normalizar_archivos_soporte,
    Cantidad_maxima_archivos,
    Tamano_total_maximo,
)
from server.services.servicios_usuarios import (
    existe_usuario,
    obtener_usuario_por_id,
    unir_nombre_usuario,
)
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
    obtener_coordinadores_instructor,
    obtener_instructores_aprendiz,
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


def _a_object_id(id_novedad):
    try:
        return ObjectId(id_novedad)
    except (InvalidId, TypeError):
        return None


def _serializar(doc):
    # Convierte ObjectId a str para poder devolver JSON
    if doc is None:
        return None
    doc["_id"] = str(doc["_id"])
    return doc


def obtener_novedades_usuario(identi_user):
    """Devuelve las novedades creadas por el usuario, de la más reciente a la más antigua."""
    if not identi_user:
        return []

    novedades = coleccion_novedades.find(
        {"autor.identi_user": str(identi_user)},
        {
            "fecha_registro": 1,
            "tipo_nombre": 1,
            "categoria_nombre": 1,
            "datos": 1,
            "soportes.nombre_original": 1,
            "respuestas.id_respuesta": 1,
            "respuestas.leida_por_autor": 1,
        },
    ).sort("fecha_registro", DESCENDING)
    return [_serializar(dict(novedad)) for novedad in novedades]


def obtener_novedad_usuario(id_novedad, identi_user):
    """Obtiene el detalle solo cuando el usuario es quien registró la novedad."""
    oid = _a_object_id(id_novedad)
    if oid is None or not identi_user:
        return None

    novedad = coleccion_novedades.find_one(
        {"_id": oid, "autor.identi_user": str(identi_user)},
        {
            "id_tipo_novedad": 1,
            "id_categoria": 1,
            "fecha_registro": 1,
            "tipo_nombre": 1,
            "categoria_nombre": 1,
            "datos": 1,
            "soportes.nombre_original": 1,
            "soportes.nombre_guardado": 1,
            "soportes.tipo_mime": 1,
            "soportes.tamano_bytes": 1,
            "autor.nombre_user": 1,
            "autor.id_rol": ROL_APRENDIZ,
            "estado": 1,
            "respuestas": 1,
        },
    )
    return _serializar(dict(novedad)) if novedad else None


def obtener_lecturas_novedad_usuario(id_novedad, identi_user):
    """Devuelve lecturas solo al autor; None indica novedad ajena o inexistente."""
    oid = _a_object_id(id_novedad)
    if oid is None or not identi_user:
        return None

    novedad = coleccion_novedades.find_one(
        {"_id": oid, "autor.identi_user": str(identi_user)},
        {"destinatarios.nombre_user": 1, "destinatarios.leido": 1,
         "destinatarios.fecha_lectura": 1},
    )
    if novedad is None:
        return None

    return [
        {
            "nombre_user": destinatario.get("nombre_user") or "Usuario",
            "leido": destinatario.get("leido") is True,
            "fecha_lectura": destinatario.get("fecha_lectura"),
        }
        for destinatario in novedad.get("destinatarios", [])
    ]


def obtener_novedades_recibidas(identi_user):
    """Devuelve las novedades recibidas por el usuario, de la más reciente a la más antigua."""
    if not identi_user:
        return []

    novedades = coleccion_novedades.find(
        {"destinatarios.identi_user": str(identi_user)},
        {
            "fecha_registro": 1,
            "tipo_nombre": 1,
            "categoria_nombre": 1,
            "datos": 1,
            "soportes.nombre_original": 1,
            "autor.nombre_user": 1,
            "autor.id_rol": ROL_APRENDIZ,
            "estado": 1,
            "destinatarios.$": 1,  # Solo trae el destinatario correspondiente
        },
    ).sort("fecha_registro", DESCENDING)
    return [_serializar(dict(novedad)) for novedad in novedades]


def obtener_resumen_inicio(identi_user, incluir_propias, incluir_recibidas):
    """Calcula contadores y las cinco novedades prioritarias para el inicio."""
    identi_user = str(identi_user or "")
    resumen = {"totales": {}, "contexto_ultimas": None, "ultimas": []}
    if not identi_user:
        return resumen

    if incluir_propias:
        filtro_propias = {"autor.identi_user": identi_user}
        resumen["totales"]["registradas"] = coleccion_novedades.count_documents(
            filtro_propias
        )
        resumen["totales"]["respondidas"] = coleccion_novedades.count_documents(
            {**filtro_propias, "respuestas.0": {"$exists": True}}
        )

    if incluir_recibidas:
        filtro_recibidas = {"destinatarios.identi_user": identi_user}
        resumen["totales"]["recibidas"] = coleccion_novedades.count_documents(
            filtro_recibidas
        )
        pipeline = [
            {"$match": filtro_recibidas},
            {"$unwind": "$destinatarios"},
            {"$match": {"destinatarios.identi_user": identi_user}},
            {
                "$addFields": {
                    "_pendiente_lectura": {
                        "$ne": ["$destinatarios.leido", True]
                    }
                }
            },
            {"$sort": {"_pendiente_lectura": -1, "fecha_registro": -1}},
            {"$limit": 5},
            {
                "$project": {
                    "fecha_registro": 1,
                    "tipo_nombre": 1,
                    "categoria_nombre": 1,
                    "autor.nombre_user": 1,
                    "autor.id_rol": 1,
                    "estado": 1,
                    "destinatarios": ["$destinatarios"],
                }
            },
        ]
        resumen["contexto_ultimas"] = "recibida"
        resumen["ultimas"] = [
            _serializar(dict(novedad))
            for novedad in coleccion_novedades.aggregate(pipeline)
        ]
    elif incluir_propias:
        filtro_propias = {"autor.identi_user": identi_user}
        pipeline = [
            {"$match": filtro_propias},
            {
                "$addFields": {
                    "_tiene_respuesta_sin_leer": {
                        "$gt": [
                            {
                                "$size": {
                                    "$filter": {
                                        "input": {"$ifNull": ["$respuestas", []]},
                                        "as": "respuesta",
                                        "cond": {
                                            "$ne": [
                                                "$$respuesta.leida_por_autor",
                                                True,
                                            ]
                                        },
                                    }
                                }
                            },
                            0,
                        ]
                    }
                }
            },
            {
                "$sort": {
                    "_tiene_respuesta_sin_leer": -1,
                    "fecha_registro": -1,
                }
            },
            {"$limit": 5},
            {
                "$project": {
                    "fecha_registro": 1,
                    "tipo_nombre": 1,
                    "categoria_nombre": 1,
                    "datos": 1,
                    "respuestas.id_respuesta": 1,
                    "respuestas.leida_por_autor": 1,
                }
            },
        ]
        resumen["contexto_ultimas"] = "propia"
        resumen["ultimas"] = [
            _serializar(dict(novedad))
            for novedad in coleccion_novedades.aggregate(pipeline)
        ]

    return resumen


def contar_novedades_no_leidas(identi_user):
    """Cuenta novedades con un destinatario pendiente para este usuario."""
    if not identi_user:
        return 0

    return coleccion_novedades.count_documents(
        {
            "destinatarios": {
                "$elemMatch": {
                    "identi_user": str(identi_user),
                    "leido": {"$ne": True},
                }
            }
        }
    )


def contar_respuestas_no_leidas(identi_user):
    """Cuenta respuestas nuevas en las novedades propias del usuario."""
    if not identi_user:
        return 0

    conteo = list(
        coleccion_novedades.aggregate(
            [
                {"$match": {"autor.identi_user": str(identi_user)}},
                {"$unwind": "$respuestas"},
                {"$match": {"respuestas.leida_por_autor": {"$ne": True}}},
                {"$count": "cantidad"},
            ]
        )
    )
    return conteo[0]["cantidad"] if conteo else 0


def marcar_respuestas_como_leidas(id_novedad, identi_user):
    """Marca como leídas todas las respuestas pendientes de una novedad propia."""
    oid = _a_object_id(id_novedad)
    if oid is None or not identi_user:
        return None

    filtro_autor = {"_id": oid, "autor.identi_user": str(identi_user)}
    if coleccion_novedades.find_one(filtro_autor, {"_id": 1}) is None:
        return None

    resultado = coleccion_novedades.update_one(
        filtro_autor,
        {
            "$set": {
                "respuestas.$[respuesta].leida_por_autor": True,
                "respuestas.$[respuesta].fecha_lectura": datetime.now(),
            }
        },
        array_filters=[{"respuesta.leida_por_autor": {"$ne": True}}],
    )
    return resultado.modified_count > 0


def obtener_novedad_recibida(id_novedad, identi_user):
    """Obtiene el detalle solo cuando el usuario es uno de sus destinatarios."""
    oid = _a_object_id(id_novedad)
    if oid is None or not identi_user:
        return None

    novedad = coleccion_novedades.find_one(
        {
            "_id": oid,
            "destinatarios.identi_user": str(identi_user),
        },
        {
            "id_tipo_novedad": 1,
            "id_categoria": 1,
            "fecha_registro": 1,
            "tipo_nombre": 1,
            "categoria_nombre": 1,
            "datos": 1,
            "soportes.nombre_original": 1,
            "soportes.nombre_guardado": 1,
            "soportes.tipo_mime": 1,
            "soportes.tamano_bytes": 1,
            "autor.nombre_user": 1,
            "autor.id_rol": ROL_APRENDIZ,
            "estado": 1,
            "destinatarios.$": 1,
            "respuestas": 1,
        },
    )
    return _serializar(dict(novedad)) if novedad else None


def obtener_soporte_novedad_recibida(id_novedad, identi_user, nombre_guardado):
    """Busca el archivo dentro de una novedad recibida y valida su ruta real."""
    oid = _a_object_id(id_novedad)
    if oid is None or not identi_user or not nombre_guardado:
        return None

    novedad = coleccion_novedades.find_one(
        {
            "_id": oid,
            "destinatarios.identi_user": str(identi_user),
        },
        {"soportes": 1},
    )
    if novedad is None:
        return None

    return _buscar_soporte_seguro(novedad, nombre_guardado)


def obtener_soporte_novedad_usuario(id_novedad, identi_user, nombre_guardado):
    """Busca un adjunto solo en novedades creadas por el usuario."""
    oid = _a_object_id(id_novedad)
    if oid is None or not identi_user or not nombre_guardado:
        return None

    novedad = coleccion_novedades.find_one(
        {"_id": oid, "autor.identi_user": str(identi_user)},
        {"soportes": 1},
    )
    if novedad is None:
        return None

    return _buscar_soporte_seguro(novedad, nombre_guardado)


def _buscar_soporte_seguro(novedad, nombre_guardado):
    soporte = next(
        (
            item
            for item in novedad.get("soportes", [])
            if item.get("nombre_guardado") == nombre_guardado
        ),
        None,
    )
    if soporte is None or not soporte.get("ruta"):
        return None

    carpeta_raiz = os.path.realpath(CARPETA_SOPORTES)
    ruta_absoluta = os.path.realpath(soporte["ruta"])
    try:
        pertenece_a_soportes = os.path.commonpath(
            [carpeta_raiz, ruta_absoluta]
        ) == carpeta_raiz
    except ValueError:
        pertenece_a_soportes = False

    if not pertenece_a_soportes or not os.path.isfile(ruta_absoluta):
        return None

    return {**soporte, "ruta": ruta_absoluta}


def _id_opcion_novedad(valor):
    if isinstance(valor, dict):
        valor = valor.get("id", "")
    return valor if isinstance(valor, str) else ""


def _validar_textos_otro(tipo, datos):
    campos = []
    if str(tipo.get("nom_novedad", "")).strip().casefold() == "otro":
        campos.append(("descripcion", "La descripcion de la novedad"))
    if _id_opcion_novedad(datos.get("motivo_inasistencia")).casefold() == "otro":
        campos.append(("detalle_motivo", "El detalle del motivo"))
    if _id_opcion_novedad(datos.get("tipo_permiso")).casefold() == "otro":
        campos.append(("otro_permiso", "El detalle del permiso"))

    for nombre, etiqueta in campos:
        valor = datos.get(nombre)
        if not isinstance(valor, str) or len(valor.strip()) < 20:
            raise ValueError(
                f"{etiqueta} debe tener al menos 20 caracteres cuando eliges Otro"
            )
        datos[nombre] = valor.strip()


def guardar_novedad(
    identi_user,
    id_rol,
    id_tipo_novedad,
    id_categoria,
    datos,
    archivos=None,
):
    """
    `datos` contiene los campos variables del formulario.
    Si se recibe una categoría, debe existir en `categoria_tipo_novedad`
    y pertenecer al tipo indicado. Sin categoría, no se guardan campos
    de categoría en el documento Mongo.
    archivos: lista de FileStorage (opcional)
    Devuelve el id (str) de la novedad creada, o None si falla la validación.
    """
    datos = datos or {}
    archivos = normalizar_archivos_soporte(archivos)
    if not archivos:
        raise ValueError("Debes adjuntar al menos un soporte para registrar la novedad")

    # Validaciones contra PostgreSQL
    if not existe_usuario(identi_user):
        return None
    tipo = ejecutar_consulta(
        """
        SELECT tn.id_tipo_novedad, tn.nom_novedad
        FROM tipo_novedad tn
        JOIN tipo_novedad_roles tnr
          ON tnr.id_tipo_novedad = tn.id_tipo_novedad
        WHERE tn.id_tipo_novedad = %s AND tnr.id_rol = %s
        """,
        (id_tipo_novedad, id_rol),
        "one",
    )
    if tipo is None:
        return None

    _validar_textos_otro(tipo, datos)

    categorias_del_tipo = ejecutar_consulta(
        """
        SELECT id_categoria, nombre_categoria
        FROM categoria_tipo_novedad
        WHERE id_tipo_novedad = %s
        """,
        (id_tipo_novedad,),
    )
    categoria = None
    if id_categoria is not None:
        categoria = next(
            (
                fila
                for fila in categorias_del_tipo
                if fila["id_categoria"] == id_categoria
            ),
            None,
        )
        if categoria is None:
            raise ValueError(
                "La categoría seleccionada no existe para este tipo de novedad"
            )
    elif categorias_del_tipo:
        raise ValueError(
            "Debes seleccionar una categoría para este tipo de novedad",
        )

    if str(id_rol) == str(ROL_APRENDIZ):
        destinatarios = obtener_instructores_aprendiz(identi_user)
        if not destinatarios:
            raise ValueError(
                "No se encontraron instructores asociados a tu ficha. "
                "No se registró la novedad."
            )
    elif str(id_rol) == str(ROL_INSTRUCTOR):
        destinatarios = obtener_coordinadores_instructor(identi_user)
        if not destinatarios:
            raise ValueError(
                "No se encontró un coordinador asociado a tu usuario. "
                "No se registró la novedad."
            )
    else:
        raise ValueError(
            "Tu rol no tiene destinatarios configurados para novedades",
        )

    destinatarios = list(dict.fromkeys(str(d) for d in destinatarios))
    if not all(existe_usuario(d) for d in destinatarios):
        return None

    ahora = datetime.now()
    documento = {
        "autor": {
            "identi_user": str(identi_user),
            "nombre_user": unir_nombre_usuario(
                obtener_usuario_por_id(
                    identi_user,
                )
            ).get("nombre"),
            "id_rol": id_rol,
        },
        "id_tipo_novedad": tipo["id_tipo_novedad"],
        "tipo_nombre": tipo["nom_novedad"],
        "fecha_registro": ahora,
        "datos": datos,
        "destinatarios": [
            {
                "identi_user": d,
                "nombre_user": unir_nombre_usuario(
                    obtener_usuario_por_id(d),
                ).get("nombre"),
                "leido": False,
                "fecha_lectura": None,
                "hora_lectura": None,
            }
            for d in destinatarios
        ],
        "soportes": [],
    }
    if categoria is not None:
        documento["id_categoria"] = categoria["id_categoria"]
        documento["categoria_nombre"] = categoria["nombre_categoria"]
    id_guardado = coleccion_novedades.insert_one(documento).inserted_id

    # Primero se confirma el documento en Mongo; solo después se escribe el
    # archivo. Si falla el archivo o el update, se limpian ambos recursos.
    soportes_guardados = []
    tamano_total = 0
    try:
        for archivo in archivos:
            soporte = guardar_archivo_soporte(archivo, identi_user)
            if soporte:
                soportes_guardados.append(soporte)
                tamano_total += soporte["tamano_bytes"]
                if tamano_total > Tamano_total_maximo:
                    raise ValueError(
                        "Los soportes superan el tamaño total permitido",
                    )
        if soportes_guardados:
            resultado = coleccion_novedades.update_one(
                {"_id": id_guardado},
                {"$set": {"soportes": soportes_guardados}},
            )
            if resultado.modified_count != 1:
                raise RuntimeError(
                    "No se pudieron asociar los soportes a la novedad",
                )
    except Exception:
        for soporte in soportes_guardados:
            eliminar_soporte(soporte)
        coleccion_novedades.delete_one({"_id": id_guardado})
        raise

    return str(id_guardado)


def agregar_soporte(id_novedad, archivos):
    """Agrega uno o varios soportes a una novedad ya existente."""
    oid = _a_object_id(id_novedad)
    if oid is None:
        return False
    novedad = coleccion_novedades.find_one(
        {"_id": oid}, {"autor.identi_user": 1, "soportes": 1}
    )
    if novedad is None:
        return False
    identi_user = novedad.get("autor", {}).get("identi_user")
    if not identi_user:
        return False

    archivos = normalizar_archivos_soporte(archivos)
    soportes_previos = novedad.get("soportes", [])
    if len(soportes_previos) + len(archivos) > Cantidad_maxima_archivos:
        raise ValueError(
            f"Una novedad puede tener como máximo {Cantidad_maxima_archivos} evidencias"
        )
    tamano_previo = sum(s.get("tamano_bytes", 0) for s in soportes_previos)
    soportes = []
    try:
        for archivo in archivos:
            soportes.append(guardar_archivo_soporte(archivo, identi_user))
        if not soportes:
            return False
        if (
            tamano_previo + sum(s["tamano_bytes"] for s in soportes)
            > Tamano_total_maximo
        ):
            raise ValueError("Los soportes superan el tamaño total permitido")
        resultado = coleccion_novedades.update_one(
            {"_id": oid}, {"$push": {"soportes": {"$each": soportes}}}
        )
        if resultado.modified_count != 1:
            raise RuntimeError("No se pudieron asociar los soportes a la novedad")
        return True
    except Exception:
        for soporte in soportes:
            eliminar_soporte(soporte)
        raise


def crear_indices():
    """Ejecutar una vez al iniciar la app."""
    coleccion_novedades.create_index(
        [("autor.identi_user", 1), ("fecha_registro", DESCENDING)]
    )
    coleccion_novedades.create_index(
        [("destinatarios.identi_user", 1), ("fecha_registro", DESCENDING)]
    )
    coleccion_novedades.create_index(
        [("destinatarios.identi_user", 1), ("destinatarios.leido", 1)]
    )
    coleccion_novedades.create_index("estado")
    coleccion_novedades.create_index("id_ficha")


def marcar_como_leida(id_novedad, identi_user):
    """Marca como leída solo para ese destinatario.
    Devuelve True si la marcó, False si ya estaba leída y None si no existe
    o el usuario no es destinatario."""
    oid = _a_object_id(id_novedad)
    if oid is None or not identi_user:
        return None
    resultado = coleccion_novedades.update_one(
        {
            "_id": oid,
            "destinatarios": {
                "$elemMatch": {
                    "identi_user": str(identi_user),
                    "leido": {"$ne": True},
                }
            },
        },
        {
            "$set": {
                "destinatarios.$.leido": True,
                "destinatarios.$.fecha_lectura": datetime.now(),
            }
        },
    )
    if resultado.modified_count == 1:
        return True

    destinatario = coleccion_novedades.find_one(
        {
            "_id": oid,
            "destinatarios.identi_user": str(identi_user),
        },
        {"destinatarios.$": 1},
    )
    if destinatario is None:
        return None
    return False


def agregar_respuesta(id_novedad, identi_user, mensaje, id_rol, archivos=None):
    oid = _a_object_id(id_novedad)
    if oid is None or not existe_usuario(identi_user):
        return False
    if not rol_tiene_permiso(id_rol, PERMISO_NOVEDADES_RESPONDER):
        return False

    filtro_novedad = {
        "_id": oid,
        "destinatarios.identi_user": str(identi_user),
    }
    if coleccion_novedades.find_one(filtro_novedad, {"_id": 1}) is None:
        return False

    usuario = obtener_usuario_por_id(identi_user)
    nombre_usuario = unir_nombre_usuario(usuario or {}).get("nombre") or "Usuario"
    archivos = normalizar_archivos_soporte(archivos)
    respuesta = {
        "id_respuesta": uuid.uuid4().hex,
        "identi_user": str(identi_user),
        "nombre_user": nombre_usuario,
        "id_rol": int(id_rol),
        "mensaje": mensaje,
        "fecha": datetime.now(),
        "leida_por_autor": False,
        "fecha_lectura": None,
        "soportes": [],
    }
    soportes = []
    try:
        for archivo in archivos:
            soporte = guardar_archivo_soporte(archivo, identi_user)
            if soporte:
                soportes.append(soporte)
        respuesta["soportes"] = soportes
        resultado = coleccion_novedades.update_one(
            filtro_novedad, {"$push": {"respuestas": respuesta}}
        )
        if resultado.modified_count != 1:
            raise RuntimeError("No se pudo asociar la respuesta a la novedad")
        return True
    except Exception:
        for soporte in soportes:
            eliminar_soporte(soporte)
        raise


def cambiar_estado(id_novedad, nuevo_estado, identi_user):
    oid = _a_object_id(id_novedad)
    if oid is None:
        return False
    existe = ejecutar_consulta(
        "SELECT id_estado FROM estado_novedad WHERE id_estado = %s",
        (nuevo_estado,),
        "one",
    )
    if existe is None:
        return False
    resultado = coleccion_novedades.update_one(
        {"_id": oid},
        {
            "$set": {"estado": nuevo_estado},
            "$push": {
                "historial_estados": {
                    "estado": nuevo_estado,
                    "fecha": datetime.now(),
                    "identi_user": str(identi_user),
                }
            },
        },
    )
    return resultado.modified_count == 1


def eliminar_novedad(id_novedad):
    """Borrado real. Recomendado:
    usar cambiar_estado(..., ESTADO_CERRADA) en su lugar."""
    oid = _a_object_id(id_novedad)
    if oid is None:
        return False
    doc = coleccion_novedades.find_one(
        {"_id": oid}, {"soportes": 1, "respuestas.soportes": 1}
    )
    if doc is None:
        return False
    for s in doc.get("soportes", []):
        eliminar_soporte(s)
    for respuesta in doc.get("respuestas", []):
        for soporte in respuesta.get("soportes", []):
            eliminar_soporte(soporte)
    return coleccion_novedades.delete_one({"_id": oid}).deleted_count == 1
