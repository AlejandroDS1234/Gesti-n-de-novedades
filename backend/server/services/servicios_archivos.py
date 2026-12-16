import os
import uuid
from datetime import datetime
from werkzeug.utils import secure_filename

CARPETA_SOPORTES = os.getenv("CARPETA_SOPORTES", "./static/uploads/novedades")
os.makedirs(CARPETA_SOPORTES, exist_ok=True)
tipos_archivos = {"pdf", "png", "jpg", "jpeg"}
tipos_mime_archivos = {
    "pdf": "application/pdf",
    "png": "image/png",
    "jpg": "image/jpeg",
    "jpeg": "image/jpeg",
}
Tamano_maximo = 5 * 1024 * 1024  # 5 MB por archivo
Cantidad_maxima_archivos = 3
Tamano_total_maximo = Cantidad_maxima_archivos * Tamano_maximo
Tamano_maximo_peticion = Tamano_total_maximo + 1024 * 1024  # margen multipart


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


def _tipo_real_archivo(firma):
    if firma.startswith(b"%PDF-"):
        return "pdf"
    if firma.startswith(b"\x89PNG\r\n\x1a\n"):
        return "png"
    if firma.startswith(b"\xff\xd8\xff"):
        return "jpg"
    return None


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
    extension = os.path.splitext(nombre_original)[1].lower().lstrip(".")
    if extension not in tipos_archivos:
        raise ValueError(f"Extensión no permitida: .{extension}")

    try:
        archivo.stream.seek(0, os.SEEK_END)
        tamano = archivo.stream.tell()
        archivo.stream.seek(0)
        firma = archivo.stream.read(1024)
        archivo.stream.seek(0)
    except (AttributeError, OSError, ValueError) as error:
        raise ValueError("No se pudo validar el contenido del archivo") from error

    if tamano > Tamano_maximo:
        raise ValueError("Cada archivo debe pesar como maximo 5 MB")

    extension_real = _tipo_real_archivo(firma)
    son_extensiones_jpg = extension in {"jpg", "jpeg"} and extension_real == "jpg"
    if extension != extension_real and not son_extensiones_jpg:
        raise ValueError(
            "La extensiÃ³n no coincide con el contenido real. Usa PDF, JPG o PNG."
        )

    nombre_guardado = f"{uuid.uuid4().hex}.{extension}"
    ruta = os.path.join(carpeta_destino, nombre_guardado)
    try:
        archivo.save(ruta)
    except Exception:
        if os.path.isfile(ruta):
            os.remove(ruta)
        raise

    tamano = os.path.getsize(ruta)
    if tamano > Tamano_maximo:
        os.remove(ruta)
        raise ValueError("El archivo supera el tamano maximo de 5 MB")

    return {
        "nombre_original": nombre_original,
        "nombre_guardado": nombre_guardado,
        "ruta": ruta.replace("\\", "/"),
        "tipo_mime": tipos_mime_archivos[extension_real],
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
