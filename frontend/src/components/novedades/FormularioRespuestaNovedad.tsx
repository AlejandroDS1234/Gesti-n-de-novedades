import { useState, type FormEvent } from "react";
import { useResponderNovedad } from "../../api/novedades";

export default function FormularioRespuestaNovedad({
  idNovedad,
  identiUser,
}: {
  idNovedad: string;
  identiUser: string;
}) {
  const [mensaje, setMensaje] = useState("");
  const respuesta = useResponderNovedad(identiUser);

  function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const texto = mensaje.trim();
    if (!texto) return;
    respuesta.mutate(
      { idNovedad, mensaje: texto },
      { onSuccess: () => setMensaje("") },
    );
  }

  return (
    <section className="detail-section reply-form-section">
      <h3>Responder al aprendiz</h3>
      <form className="reply-form" onSubmit={enviar}>
        <label className="field field-wide">
          <span>Mensaje</span>
          <textarea
            value={mensaje}
            onChange={(evento) => setMensaje(evento.currentTarget.value)}
            maxLength={5000}
            rows={5}
            required
            placeholder="Escribe una respuesta clara para el aprendiz..."
          />
          <small>{mensaje.length}/5000 caracteres</small>
        </label>
        {respuesta.isError && (
          <p className="form-error" role="alert">
            {respuesta.error.message || "No se pudo enviar la respuesta."}
          </p>
        )}
        {respuesta.isSuccess && (
          <p className="detail-read-status" role="status">
            La respuesta se envió. El aprendiz recibirá una notificación en la campana.
          </p>
        )}
        <button
          className="btn-primary"
          type="submit"
          disabled={!mensaje.trim() || respuesta.isPending}
        >
          {respuesta.isPending ? "Enviando..." : "Enviar respuesta"}
        </button>
      </form>
    </section>
  );
}
