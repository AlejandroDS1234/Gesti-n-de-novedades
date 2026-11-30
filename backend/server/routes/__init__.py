from .rutas_autenticacion import autenticacion_bp
from .rutas_sesion import sesion_bp
from .rutas_roles import bp_roles
from .rutas_registro import registro_bp

blueprints = [
    autenticacion_bp,
    sesion_bp,
    bp_roles,
    registro_bp,
]
