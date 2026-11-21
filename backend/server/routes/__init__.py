from .rutas_autenticacion import autenticacion_bp
from .rutas_sesion import sesion_bp
from .rutas_registro import registro_bp
from .rutas_regapren import registro_aprendices_bp

blueprints = [
    autenticacion_bp,
    sesion_bp,
    registro_bp,
    registro_aprendices_bp,
]
