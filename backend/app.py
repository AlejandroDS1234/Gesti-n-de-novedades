from flask import Flask, abort, request
from flask_cors import CORS
from server.routes import blueprints
from server.services.servicios_archivos import CARPETA_SOPORTES
import os

app = Flask(__name__)
app.secret_key = os.getenv("SECRET_KEY")
CORS(app)


@app.before_request
def bloquear_soportes_en_la_ruta_estatica():
    """Impide que los soportes se salten la autorización de la ruta privada."""
    if not app.static_folder or not app.static_url_path:
        return None

    prefijo_estatico = f"{app.static_url_path.rstrip('/')}/"
    if not request.path.startswith(prefijo_estatico):
        return None

    ruta_solicitada = os.path.realpath(
        os.path.join(
            app.static_folder,
            request.path[len(prefijo_estatico):],
        )
    )
    carpeta_soportes = os.path.realpath(CARPETA_SOPORTES)
    try:
        es_soporte = os.path.commonpath(
            [carpeta_soportes, ruta_solicitada]
        ) == carpeta_soportes
    except ValueError:
        es_soporte = False

    if es_soporte:
        abort(404)

for bp in blueprints:
    app.register_blueprint(bp)

if __name__ == "__main__":
    print("Iniciando el servidor Flask...")
    app.run(host="0.0.0.0", debug=True, port=8200)
