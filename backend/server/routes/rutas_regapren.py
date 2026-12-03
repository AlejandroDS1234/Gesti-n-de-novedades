from flask import Blueprint, request
from server.core.respuestas import success_response, error_response
from server.core.database import ejecutar_transaccion
from server.core.seguridad import asegurar_hash_contrasena
import pandas as pd

registro_aprendices_bp = Blueprint("registro_aprendices", __name__)


@registro_aprendices_bp.route("/carga_aprendices", methods=["POST"])
def carga_aprendices():
    excel_aprendices = request.files.get("aprendices")
    if excel_aprendices is None:
        return error_response("No se proporcionó un archivo Excel", 400)

    nombre_archivo = excel_aprendices.filename.lower()
    if not nombre_archivo.endswith((".xlsx", ".xls")):
        return error_response(
            "El archivo proporcionado no es un archivo Excel válido", 400
        )
    campos_requeridos = [
        "identi_user",
        "tipo_id_user",
        "nombre1_user",
        "apellido1_user",
        "fecha_naci_user",
        "genero_user",
        "correo_user",
        "contrasena_user",
        "id_ficha",
    ]
    try:
        df_apren = pd.read_excel(excel_aprendices)
        df_no_aprobado = [
            campo for campo in campos_requeridos if campo not in df_apren.columns
        ]
        if df_no_aprobado:
            return error_response(
                f"Se encontraron registros sin el campo {', '.join(df_no_aprobado)}",
                400,
            )
        df_no_aprobado = df_apren[df_apren[campos_requeridos].isnull().any(axis=1)]
        if not df_no_aprobado.empty:
            return error_response(
                f"Se encontraron registros con campos vacíos: {df_no_aprobado.to_dict(orient='records')}",
                400,
            )
        df_apren["estado_user"] = True
        df_apren["id_rol"] = 1
        df_apren = df_apren.astype(object).where(pd.notna(df_apren), None)
        consultas = []
        for _, row in df_apren.iterrows():
            consultas.append(
                (
                    """
                INSERT INTO usuarios (
                    identi_user, tipo_id_user, nombre1_user,nombre2_user, apellido1_user,
                    apellido2_user, fecha_naci_user, genero_user, correo_user,
                    contrasena_user, estado_user, id_rol
                ) VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
                """,
                    (
                        row["identi_user"],
                        row["tipo_id_user"],
                        row["nombre1_user"],
                        row["nombre2_user"],
                        row["apellido1_user"],
                        row["apellido2_user"],
                        row["fecha_naci_user"],
                        row["genero_user"],
                        row["correo_user"],
                        asegurar_hash_contrasena(row["contrasena_user"]),
                        row["estado_user"],
                        row["id_rol"],
                    ),
                )
            )
            consultas.append(
                (
                    """
                    INSERT INTO aprendices (
                        identi_user, id_ficha
                    ) VALUES (%s, %s)
                    """,
                    (
                        row["identi_user"],
                        row["id_ficha"],
                    ),
                )
            )
        ejecutar_transaccion(consultas)
        return success_response(
            {"mensaje": "Datos de aprendices cargados exitosamente"}
        )

    except Exception:
        return error_response("ha ocurrido un error al procesar el archivo", 400)
