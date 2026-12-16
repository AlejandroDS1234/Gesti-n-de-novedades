from .rutas_autenticacion import autenticacion_bp
from .rutas_sesion import sesion_bp
from .rutas_roles import bp_roles
from .rutas_registro import registro_bp
from .rutas_regapren import registro_aprendices_bp
from .rutas_novedades import novedades_bp
from .rutas_admin import admin_bp
from .rutas_cargas_masivas import cargas_masivas_bp

blueprints = [
    autenticacion_bp,
    sesion_bp,
    bp_roles,
    registro_bp,
    registro_aprendices_bp,
    novedades_bp,
    admin_bp,
    cargas_masivas_bp,
]
