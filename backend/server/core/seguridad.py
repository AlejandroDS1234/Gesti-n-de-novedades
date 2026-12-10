from werkzeug.security import generate_password_hash


_PREFIJOS_HASH_WERKZEUG = ("scrypt:", "pbkdf2:")


def asegurar_hash_contrasena(contrasena):
    """Devuelve una contraseña en formato Werkzeug sin volver a hashear hashes existentes."""
    valor = str(contrasena)
    if valor.startswith(_PREFIJOS_HASH_WERKZEUG):
        return valor
    return generate_password_hash(valor)
