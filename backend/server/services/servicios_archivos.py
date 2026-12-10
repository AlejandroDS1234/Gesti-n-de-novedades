import os
import uuid
from datetime import datetime
from werkzeug.utils import secure_filename

CARPETA_SOPORTES = os.getenv("CARPETA_SOPORTES", "./static/uploads/novedades")
os.makedirs(CARPETA_SOPORTES, exist_ok=True)
tipos_archivos = {"pdf", "png", "jpg", "jpeg", "doc", "docx", "xls", "xlsx"}
Tamano_maximo = 10 * 1024 * 1024  # 10 MB
Cantidad_maxima_archivos = 5
Tamano_total_maximo = Cantidad_maxima_archivos * Tamano_maximo


def normalizar_archivos_soporte(archivos):
    if archivos is not None and hasattr(archivos, "filename"):
        archivos = [archivos]
    archivos_validos = [
        archivo for archivo in (archivos or [])
        if archivo is not None and archivo.filename
    ]
    if len(archivos_validos) > Cantidad_maxima_archivos:
        raise ValueError(
            f"Puedes adjuntar como máximo {Cantidad_maxima_archivos} archivos"
        )
    return archivos_validos


def guardar_archivo_soporte(archivo, identi_user):
    """
    Guarda un soporte dentro de la carpeta del usuario y devuelve
    el diccionario de metadatos para guardar en Mongo, o None si no es válido.
    """
    if archivo is None or not archivo.filename:
        return None

    carpeta_usuario = secure_filename(str(identi_user))
    if not carpeta_usuario or carpeta_usuario != str(identi_user):
        raise ValueError("La identificación del usuario no es válida para guardar soportes")

    carpeta_destino = os.path.join(CARPETA_SOPORTES, carpeta_usuario)
    os.makedirs(carpeta_destino, exist_ok=True)

    nombre_original = secure_filename(archivo.filename)
    extension = (
        nombre_original.rsplit(".", 1)[-1].lower() if "." in nombre_original else ""
    )
    if extension not in tipos_archivos:
        raise ValueError(f"Extensión no permitida: .{extension}")

    nombre_guardado = f"{uuid.uuid4().hex}.{extension}"
    ruta = os.path.join(carpeta_destino, nombre_guardado)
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


def eliminar_soporte(soporte: dict):
    ruta = soporte.get("ruta")
    if not ruta:
        return False

    carpeta_raiz = os.path.realpath(CARPETA_SOPORTES)
    ruta_absoluta = os.path.realpath(ruta)
    try:
        pertenece_a_soportes = os.path.commonpath(
            [carpeta_raiz, ruta_absoluta]
        ) == carpeta_raiz
    except ValueError:
        pertenece_a_soportes = False

    if pertenece_a_soportes and os.path.isfile(ruta_absoluta):
        os.remove(ruta_absoluta)
        return True
    return False
