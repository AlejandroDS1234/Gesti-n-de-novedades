import pandas as pd
from flask import Blueprint, current_app, request

from server.core.database import ejecutar_consulta, ejecutar_transaccion
from server.core.decoradores import necesita
from server.core.respuestas import error_response, success_response
from server.core.seguridad import asegurar_hash_contrasena
from server.services.servicios_sesion import esta_sesion_guardada, obtener_usuario

cargas_masivas_bp = Blueprint("cargas_masivas", __name__)


def _es_admin():
    usuario = obtener_usuario()
    return bool(usuario and usuario.get("id_rol") == 4)


def _proteger_admin(funcion):
    return necesita(
        "una sesión de administrador",
        lambda: esta_sesion_guardada() and _es_admin(),
        redireccion="/login",
    )(funcion)


def _leer_excel(campo, columnas):
    archivo = request.files.get(campo)
    if archivo is None or not archivo.filename:
        return None, "Selecciona un archivo Excel"
    if not archivo.filename.lower().endswith((".xlsx", ".xls")):
        return None, "El archivo debe tener formato .xlsx o .xls"
    try:
        tabla = pd.read_excel(archivo, dtype=str)
        tabla = tabla.astype(object).where(pd.notna(tabla), None)
    except Exception:
        return None, "No se pudo leer el archivo Excel"
    faltantes = [columna for columna in columnas if columna not in tabla.columns]
    if faltantes:
        return None, f"Faltan estas columnas: {', '.join(faltantes)}"
    if tabla.empty:
        return None, "El archivo no contiene registros"
    return tabla, None


def _texto(valor):
    return "" if valor is None or pd.isna(valor) else str(valor).strip()


def _procesar_personas(tabla, tipo):
    campos_comunes = [
        "identi_user", "tipo_id_user", "nombre1_user", "apellido1_user",
        "fecha_naci_user", "genero_user", "correo_user", "contrasena_user",
    ]
    campos_opcionales = ["nombre2_user", "apellido2_user"]
    ids, correos = set(), set()
    consultas = []

    for indice, fila in tabla.iterrows():
        numero_fila = indice + 2
        persona = {campo: _texto(fila.get(campo)) for campo in campos_comunes + campos_opcionales}
        adicionales = {campo: _texto(fila.get(campo)) for campo in ("id_area", "id_coordinador", "tipo_vinculacion")}
        faltantes = [campo for campo in campos_comunes if not persona[campo]]
        if tipo == "coordinadores" and not adicionales["id_area"]:
            faltantes.append("id_area")
        if tipo == "instructores":
            faltantes.extend(campo for campo in ("id_area", "id_coordinador", "tipo_vinculacion") if not adicionales[campo])
        if faltantes:
            return None, f"Fila {numero_fila}: faltan valores en {', '.join(faltantes)}"

        identificacion = persona["identi_user"]
        correo = persona["correo_user"].casefold()
        if identificacion in ids or correo in correos:
            return None, f"Fila {numero_fila}: documento o correo repetido dentro del archivo"
        ids.add(identificacion)
        correos.add(correo)

        if persona["tipo_id_user"].upper() not in ("CC", "TI", "CE", "PEP", "PPT"):
            return None, f"Fila {numero_fila}: tipo_id_user debe ser CC, TI, CE, PEP o PPT"
        genero = persona["genero_user"].lower()
        if genero not in ("masculino", "femenino", "otro"):
            return None, f"Fila {numero_fila}: genero_user debe ser masculino, femenino u otro"
        persona["tipo_id_user"] = persona["tipo_id_user"].upper()
        persona["genero_user"] = genero
        try:
            persona["fecha_naci_user"] = pd.to_datetime(persona["fecha_naci_user"], errors="raise").date()
        except Exception:
            return None, f"Fila {numero_fila}: fecha_naci_user no es una fecha válida"

        if ejecutar_consulta(
            "SELECT 1 FROM usuarios WHERE identi_user = %s OR lower(btrim(correo_user)) = %s LIMIT 1",
            (identificacion, correo), cantidad="one",
        ):
            return None, f"Fila {numero_fila}: el documento o correo ya existe en el sistema"

        try:
            id_area = int(adicionales["id_area"])
        except (TypeError, ValueError):
            return None, f"Fila {numero_fila}: id_area debe ser el código numérico de un área existente"
        if not ejecutar_consulta("SELECT 1 FROM areas WHERE id_area = %s", (id_area,), cantidad="one"):
            return None, f"Fila {numero_fila}: el área {id_area} no existe"

        rol = 3 if tipo == "coordinadores" else 2
        consultas.append((
            """INSERT INTO usuarios (
                   identi_user, tipo_id_user, nombre1_user, nombre2_user,
                   apellido1_user, apellido2_user, fecha_naci_user, genero_user,
                   correo_user, contrasena_user, estado_user, id_rol
               ) VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, TRUE, %s)""",
            (identificacion, persona["tipo_id_user"], persona["nombre1_user"],
             persona["nombre2_user"] or None, persona["apellido1_user"],
             persona["apellido2_user"] or None, persona["fecha_naci_user"], genero,
             persona["correo_user"], asegurar_hash_contrasena(persona["contrasena_user"]), rol),
        ))

        if tipo == "coordinadores":
            consultas.append((
                "INSERT INTO coordinadores (identi_user, id_area) VALUES (%s, %s)",
                (identificacion, id_area),
            ))
        else:
            coordinador = adicionales["id_coordinador"]
            if not ejecutar_consulta(
                "SELECT 1 FROM coordinadores WHERE identi_user = %s", (coordinador,), cantidad="one"
            ):
                return None, f"Fila {numero_fila}: id_coordinador no corresponde a un coordinador existente"
            vinculacion = adicionales["tipo_vinculacion"].casefold()
            if vinculacion not in ("planta", "contratista"):
                return None, f"Fila {numero_fila}: tipo_vinculacion debe ser Planta o Contratista"
            consultas.append((
                "INSERT INTO instructores (identi_user, tipo_vinculacion, id_coordinador, id_area) VALUES (%s, %s, %s, %s)",
                (identificacion, vinculacion.capitalize(), coordinador, id_area),
            ))

    return consultas, None


def _cargar(tipo, nombre_campo, columnas):
    tabla, error = _leer_excel(nombre_campo, columnas)
    if error:
        return error_response(error, 400)
    consultas, error = _procesar_personas(tabla, tipo)
    if error:
        return error_response(error, 400)
    try:
        ejecutar_transaccion(consultas)
    except Exception:
        current_app.logger.exception("Falló la carga masiva de %s", tipo)
        return error_response("No se pudo completar la carga; revisa los datos y vuelve a intentar", 409)
    return success_response(
        {"mensaje": f"Se cargaron {len(tabla)} {tipo} correctamente", "total": len(tabla)},
        message=f"Se cargaron {len(tabla)} {tipo} correctamente",
    )


_COLUMNAS_BASE = [
    "identi_user", "tipo_id_user", "nombre1_user", "apellido1_user",
    "fecha_naci_user", "genero_user", "correo_user", "contrasena_user",
]


@cargas_masivas_bp.route("/api/admin/cargas/coordinadores", methods=["POST"])
@_proteger_admin
def cargar_coordinadores():
    return _cargar("coordinadores", "coordinadores", _COLUMNAS_BASE + ["id_area"])


@cargas_masivas_bp.route("/api/admin/cargas/instructores", methods=["POST"])
@_proteger_admin
def cargar_instructores():
    return _cargar(
        "instructores", "instructores",
        _COLUMNAS_BASE + ["tipo_vinculacion", "id_area", "id_coordinador"],
    )
