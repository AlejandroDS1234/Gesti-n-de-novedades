import { useState } from "react";
import { Link } from "react-router-dom";
import {
  useLecturasNovedad,
  type NovedadRecibida,
} from "../../api/novedades";
import { estaLeida, mostrarFechaNovedad } from "../../utils/novedades";

type TarjetaNovedadProps = {
  novedad: NovedadRecibida;
  contexto: "recibida" | "propia";
  rutaBase: string;
  identiUser: string;
};

function PanelLecturasNovedad({
  idNovedad,
  identiUser,
}: {
  idNovedad: string;
  identiUser: string;
}) {
  const lecturas = useLecturasNovedad(idNovedad, identiUser, true);
  const destinatarios = lecturas.data ?? [];
  const leyeron = destinatarios.filter((destinatario) => destinatario.leido);
  const pendientes = destinatarios.filter((destinatario) => !destinatario.leido);

  return (
    <div className="notice-readers-panel" aria-live="polite">
      {lecturas.isLoading ? (
        <p className="muted">Cargando destinatarios...</p>
      ) : lecturas.isError ? (
        <div className="notice-readers-error" role="alert">
          <span>{lecturas.error.message || "No se pudieron cargar las lecturas."}</span>
          <button className="btn-secondary small" type="button" onClick={() => void lecturas.refetch()}>
            Reintentar
          </button>
        </div>
      ) : destinatarios.length === 0 ? (
        <p className="muted">Esta novedad no tiene destinatarios registrados.</p>
      ) : (
        <div className="notice-readers-groups">
          <section> 
            <h5>Leídas ({leyeron.length})</h5>
            {leyeron.length === 0 ? <p className="muted">Aún nadie la ha leído.</p> : (
              <ul>{leyeron.map((persona, indice) => (
                <li key={`${persona.nombre_user}-${indice}`}>
                  <span>{persona.nombre_user}</span>
                  {persona.fecha_lectura && <small>{mostrarFechaNovedad(persona.fecha_lectura)}</small>}
                </li>
              ))}</ul>
            )}
          </section>
          <section>
            <h5>Pendientes ({pendientes.length})</h5>
            {pendientes.length === 0 ? <p className="muted">Todos los destinatarios la leyeron.</p> : (
              <ul>{pendientes.map((persona, indice) => (
                <li key={`${persona.nombre_user}-${indice}`}>
                  <span>{persona.nombre_user}</span><small>Pendiente</small>
                </li>
              ))}</ul>
            )}
          </section>
        </div>
      )}
    </div>
  );
}

export default function TarjetaNovedad({
  novedad,
  contexto,
  rutaBase,
  identiUser,
}: TarjetaNovedadProps) {
  const [mostrarLecturas, setMostrarLecturas] = useState(false);
  const esPropia = contexto === "propia";
  const leida = estaLeida(novedad);
  const respuestasNuevas = (novedad.respuestas ?? []).filter(
    (respuesta) => respuesta.leida_por_autor !== true,
  ).length;
  const destino = esPropia
    ? `${rutaBase}/mis_novedades/${encodeURIComponent(novedad._id)}`
    : `${rutaBase}/novedades_recibidas/${encodeURIComponent(novedad._id)}`;

  return (
    <article className={`received-item${!esPropia && !leida ? " is-unread" : ""}${esPropia ? " is-own" : ""}`}>
      <Link
        className="received-card-link"
        to={destino}
        aria-label={`Abrir novedad ${novedad.tipo_nombre || "novedad"}`}
      >
        <div className="received-item-head">
          <div>
            {!esPropia && (
              <span className={`received-status ${leida ? "is-read" : "is-unread"}`}>
                {leida ? "Leída" : "No leída"}
              </span>
            )}
            <h4>{novedad.tipo_nombre || "Novedad"}</h4>
            {novedad.categoria_nombre && <p className="muted">{novedad.categoria_nombre}</p>}
          </div>
          <small>{mostrarFechaNovedad(novedad.fecha_registro)}</small>
        </div>

        <p className="received-author">
          <strong>{esPropia ? "Registrada por ti" : "Enviada por:"}</strong>
          {!esPropia && ` ${novedad.autor?.nombre_user || "Usuario"}`}
        </p>
        {esPropia && respuestasNuevas > 0 && (
          <div className="received-new-reply-notice">
            <span className="received-new-reply-icon" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 11.5a8.4 8.4 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.4 8.4 0 0 1-3.8-.9L3 21l1.9-5.7a8.4 8.4 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.4 8.4 0 0 1 3.8-.9h.5a8.5 8.5 0 0 1 8 8v.5Z" />
              </svg>
            </span>
            <span className="received-new-reply-copy">
              <strong>{respuestasNuevas === 1 ? "Tienes una respuesta nueva" : `Tienes ${respuestasNuevas} respuestas nuevas`}</strong>
              <small>Abre la novedad para leerla</small>
            </span>
            <span className="received-new-reply-count" aria-label={`${respuestasNuevas} respuestas nuevas`}>
              {respuestasNuevas}
            </span>
          </div>
        )}
       
      </Link>

      {esPropia && (
        <div className="notice-readers">
          <button
            className="link-btn notice-readers-toggle"
            type="button"
            aria-expanded={mostrarLecturas}
            onClick={() => setMostrarLecturas((abierto) => !abierto)}
          >
            {mostrarLecturas ? "Ocultar lecturas" : "Ver quiénes la leyeron"}
          </button>

          {mostrarLecturas && (
            <PanelLecturasNovedad idNovedad={novedad._id} identiUser={identiUser} />
          )}
        </div>
      )}
    </article>
  );
}
