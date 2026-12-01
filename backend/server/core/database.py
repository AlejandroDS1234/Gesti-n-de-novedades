import os
import uuid
from bson import ObjectId
from bson.errors import InvalidId
from pymongo import MongoClient, DESCENDING
import psycopg2
import psycopg2.extras
from pymongo.errors import PyMongoError
from werkzeug.utils import secure_filename
from datetime import datetime


def conectar():
    return psycopg2.connect(
        host=os.getenv("POSTGRES_HOST", "localhost"),
        port=os.getenv("POSTGRES_PORT", "5432"),
        database=os.getenv("POSTGRES_DB"),
        user=os.getenv("POSTGRES_USER"),
        password=os.getenv("POSTGRES_PASSWORD"),
    )


def ejecutar_comando(comando: str, parametros: tuple = ()):
    with conectar() as conexion:
        with conexion.cursor() as cursor:
            cursor.execute(comando, parametros)
            conexion.commit()


def ejecutar_consulta(
    comando: str,
    parametros: tuple = (),
    cantidad: str = "all",
):
    with conectar() as conexion:
        with conexion.cursor(
            cursor_factory=psycopg2.extras.RealDictCursor,
        ) as cursor:
            cursor.execute(comando, parametros)
            if cantidad == "one":
                resultados = cursor.fetchone()
            else:
                resultados = cursor.fetchall()
            return resultados


def ejecutar_transaccion(consultas: list[tuple[str, tuple]]) -> None:
    """
    Ejecuta varias consultas SQL dentro de una única transacción.

    Recibe una lista de pares. Cada par contiene:
      1. Una sentencia SQL con marcadores `%s`.
      2. Una tupla con los valores que reemplazan esos marcadores.

    Todas las consultas usan la misma conexión y el mismo cursor. La función
    confirma la transacción solo cuando todas se ejecutan correctamente. Si
    una consulta produce un error, revierte los cambios realizados en esta
    transacción y vuelve a lanzar el error para que la ruta que llamó la
    función pueda manejarlo.

    La conexión se cierra al terminar, tanto si la transacción tiene éxito
    como si falla.

    Args:
        consultas: consultas SQL y sus parámetros, en el orden de ejecución.
            Ejemplo:
            [
                ("INSERT INTO tabla_a (id) VALUES (%s)", (10,)),
                ("INSERT INTO tabla_b (id) VALUES (%s)", (10,)),
            ]

    Raises:
        psycopg2.Error: si PostgreSQL rechaza una consulta o falla la conexión.
        Exception: si ocurre otro error durante la ejecución. En ambos casos,
            la transacción se revierte y el error se propaga al llamador.

    Returns:
        None
    """
    conexion = conectar()

    try:
        with conexion.cursor() as cursor:
            for comando, parametros in consultas:
                cursor.execute(comando, parametros)

        # Solo confirma después de que todas las consultas hayan terminado.
        conexion.commit()

    except Exception:
        # Deshace las consultas que alcanzaron a ejecutarse en esta transacción.
        conexion.rollback()

        # Conserva el error original para que la ruta pueda responder o registrarlo.
        raise

    finally:
        # Libera la conexión incluso si ocurrió un error.
        conexion.close()


# Conexión Mongo DB

MONGO_URI = os.getenv("MONGO_URI", "mongodb://localhost:27017/")

cliente_mongo = MongoClient(MONGO_URI, serverSelectionTimeoutMS=5000)
db_mongo = cliente_mongo["Gestion_novedades"]
coleccion_novedades = db_mongo["novedades"]


def verificar_mongodb():
    try:
        cliente_mongo.admin.command("ping")
        print("Conexión a MongoDB exitosa")
        return True
    except PyMongoError as error:
        print("Error al conectar con MongoDB:", error)
        return False


def _a_object_id(id_novedad):
    try:
        return ObjectId(id_novedad)
    except (InvalidId, TypeError):
        return None


def _existe_usuario(identi_user):
    resultado = ejecutar_consulta(
        """SELECT identi_user FROM usuarios WHERE identi_user = %s
        """,
        (str(identi_user),),
        "one",
    )

    return resultado is not None


# Soportes
CARPETA_SOPORTES = os.path.join("static", "uploads", "novedades")
os.makedirs(CARPETA_SOPORTES, exist_ok=True)
tipos_archivos = {"pdf", "png", "jpg", "jpeg", "doc", "docx", "xls", "xlsx"}
Tamano_maximo = 10 * 1024 * 1024  ## 10 MB
estado_enviada, estado_revision, estado_respondida, estado_cerrada = 1, 2, 3, 4
verificar_mongodb()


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


def _serializar(doc):
    ##Convierte ObjectId a str para poder devolver JSON
    if doc is None:
        return None
    doc["_id"] = str(doc["_id"])
    return doc


def guardar_archivo_soporte(archivo):
    """
    Guarda un archivo (objeto FileStorage de Flask) en disco y devuelve
    el diccionario de metadatos para guardar en Mongo, o None si no es válido.
    """
    if archivo is None or not archivo.filename:
        return None

    nombre_original = secure_filename(archivo.filename)
    extension = (
        nombre_original.rsplit(".", 1)[-1].lower() if "." in nombre_original else ""
    )
    if extension not in tipos_archivos:
        raise ValueError(f"Extensión no permitida: .{extension}")

    nombre_guardado = f"{uuid.uuid4().hex}.{extension}"
    ruta = os.path.join(CARPETA_SOPORTES, nombre_guardado)
    archivo.save(ruta)

    tamano = os.path.getsize(ruta)
    if tamano > Tamano_maximo:
        os.remove(ruta)
        raise ValueError("El archivo supera el tamaño máximo de 10 MB")

    return {
        "nombre_original": nombre_original,
        "nombre_guardado": nombre_guardado,
        "ruta": ruta.replace("\\", "/"),
        "tipo_mime": archivo.mimetype,
        "tamano_bytes": tamano,
        "fecha_subida": datetime.now(),
    }


def agregar_soporte(id_novedad, archivo):
    """Agrega un soporte a una novedad ya existente."""
    oid = _a_object_id(id_novedad)
    if oid is None:
        return False
    soporte = guardar_archivo_soporte(archivo)
    if soporte is None:
        return False
    resultado = coleccion_novedades.update_one(
        {"_id": oid}, {"$push": {"soportes": soporte}}
    )
    return resultado.modified_count == 1


def _existe_usuario(identi_user):
    resultado = ejecutar_consulta(
        """
        SELECT identi_user
        FROM usuarios
        WHERE identi_user = %s
        """,
        (str(identi_user),),
        "one",
    )

    return resultado is not None


def guardar_novedad(
    identi_user,
    id_tipo_novedad,
    id_categoria,
    descripcion,
    destinatarios=None,
    id_ficha=None,
    archivos=None,
):
    """
    destinatarios: lista de identi_user (cédulas)
    archivos: lista de FileStorage (opcional)
    Devuelve el id (str) de la novedad creada, o None si falla la validación.
    """
    destinatarios = [str(d) for d in (destinatarios or [])]

    # Validaciones contra PostgreSQL
    if not _existe_usuario(identi_user):
        return None
    tipo = ejecutar_consulta(
        "SELECT id_tipo_novedad FROM tipo_novedad WHERE id_tipo_novedad = %s",
        (id_tipo_novedad,),
        "one",
    )
    categoria = ejecutar_consulta(
        "SELECT id_categoria FROM categoria_novedad WHERE id_categoria = %s",
        (id_categoria,),
        "one",
    )
    if tipo is None or categoria is None:
        return None
    if not all(identi_user(d) for d in destinatarios):
        return None

    ahora = datetime.now()
    soportes = [s for s in (guardar_archivo_soporte(a) for a in (archivos or [])) if s]

    documento = {
        "autor": {"identi_user": str(identi_user)},
        "id_tipo_novedad": id_tipo_novedad,
        "id_categoria": id_categoria,
        "id_ficha": id_ficha,
        "descripcion": descripcion,
        "fecha_registro": ahora,
        "estado": estado_enviada,
        "destinatarios": [
            {"identi_user": d, "leido": False, "fecha_lectura": None}
            for d in destinatarios
        ],
        "respuestas": [],
        "soportes": soportes,
        "historial_estados": [
            {"estado": estado_enviada, "fecha": ahora, "identi_user": str(identi_user)}
        ],
    }
    return str(coleccion_novedades.insert_one(documento).inserted_id)


def marcar_como_leida(id_novedad, identi_user):
    """Marca como leída solo para ese destinatario. Devuelve True si cambió algo."""
    oid = _a_object_id(id_novedad)
    if oid is None:
        return False
    resultado = coleccion_novedades.update_one(
        {
            "_id": oid,
            "destinatarios": {
                "$elemMatch": {"identi_user": str(identi_user), "leido": False}
            },
        },
        {
            "$set": {
                "destinatarios.$.leido": True,
                "destinatarios.$.fecha_lectura": datetime.now(),
            }
        },
    )
    return resultado.modified_count == 1


def agregar_respuesta(id_novedad, identi_user, mensaje, archivos=None):
    oid = _a_object_id(id_novedad)
    if oid is None or not _existe_usuario(identi_user):
        return False
    respuesta = {
        "id_respuesta": uuid.uuid4().hex,
        "identi_user": str(identi_user),
        "mensaje": mensaje,
        "fecha": datetime.now(),
        "soportes": [
            s for s in (guardar_archivo_soporte(a) for a in (archivos or [])) if s
        ],
    }
    resultado = coleccion_novedades.update_one(
        {"_id": oid}, {"$push": {"respuestas": respuesta}}
    )
    return resultado.modified_count == 1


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
    """Borrado real. Recomendado: usar cambiar_estado(..., ESTADO_CERRADA) en su lugar."""
    oid = _a_object_id(id_novedad)
    if oid is None:
        return False
    doc = coleccion_novedades.find_one({"_id": oid}, {"soportes": 1})
    if doc is None:
        return False
    for s in doc.get("soportes", []):
        if os.path.exists(s["ruta"]):
            os.remove(s["ruta"])
    return coleccion_novedades.delete_one({"_id": oid}).deleted_count == 1
