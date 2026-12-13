import { useState, type FormEvent } from "react";

export default function CambioContrasenaModal() {
  const [abierto, setAbierto] = useState(true);
  const [contrasena, setContrasena] = useState("");
  const [confirmacion, setConfirmacion] = useState("");
  const [mensaje, setMensaje] = useState("");
  const [error, setError] = useState("");
  const [guardando, setGuardando] = useState(false);

  async function cambiar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    setError("");
    setMensaje("");
    if (contrasena !== confirmacion) {
      setError("Las contraseñas no coinciden.");
      return;
    }

    setGuardando(true);
    try {
      const respuesta = await fetch("/api/contrasena/cambiar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ contrasena }),
      });
      const datos = await respuesta.json();
      if (!respuesta.ok || !datos.success) {
        throw new Error(datos.message || "No pudimos cambiar la contraseña.");
      }
      setMensaje(datos.message);
    } catch (e) {
      setError(e instanceof Error ? e.message : "No pudimos cambiar la contraseña.");
    } finally {
      setGuardando(false);
    }
  }

  if (!abierto) return null;

  return (
    <div
      className="reusable-modal-backdrop"
      onClick={(e) => e.target === e.currentTarget && setAbierto(false)}
    >
      <section
        className="reusable-modal cambio-contrasena-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="titulo-cambio-contrasena"
      >
        <button
          className="cambio-contrasena-cerrar"
          type="button"
          onClick={() => setAbierto(false)}
          aria-label="Cerrar sugerencia"
        >
          ×
        </button>
        <h3 id="titulo-cambio-contrasena">Protege tu cuenta</h3>
        <p>Te recomendamos cambiar tu contraseña. Puedes hacerlo ahora o cerrar este aviso y continuar.</p>
        {mensaje ? (
          <div className="reusable-message" role="status">
            <p>{mensaje}</p>
            <div className="reusable-modal-actions">
              <button className="btn-primary" type="button" onClick={() => setAbierto(false)}>
                Continuar
              </button>
            </div>
          </div>
        ) : (
          <form className="cambio-contrasena-form" onSubmit={cambiar}>
            <label htmlFor="modal-contrasena">Nueva contraseña</label>
            <input
              id="modal-contrasena"
              type="password"
              autoComplete="new-password"
              minLength={8}
              value={contrasena}
              onChange={(e) => setContrasena(e.target.value)}
              required
            />
            <label htmlFor="modal-confirmacion">Confirmar contraseña</label>
            <input
              id="modal-confirmacion"
              type="password"
              autoComplete="new-password"
              minLength={8}
              value={confirmacion}
              onChange={(e) => setConfirmacion(e.target.value)}
              required
            />
            {error && <p className="cambio-contrasena-error" role="alert">{error}</p>}
            <div className="reusable-modal-actions">
              <button className="btn-secondary" type="button" onClick={() => setAbierto(false)}>
                Ahora no
              </button>
              <button className="btn-primary" type="submit" disabled={guardando}>
                {guardando ? "Guardando…" : "Cambiar contraseña"}
              </button>
            </div>
          </form>
        )}
      </section>
    </div>
  );
}
