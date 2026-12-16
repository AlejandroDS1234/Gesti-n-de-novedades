import { useState } from "react";
import ArchivoAdjunto, { type SoporteNovedad } from "./ArchivoAdjunto";
import { EstadoNovedad, TarjetaInfo } from "./ComponentesReutilizables";

export type PersonaNovedad = {
  nombre?: string;
  nombre_user?: string;
  identi_user?: string;
  leido?: boolean;
  fecha_lectura?: string | null;
};

export type RespuestaNovedad = {
  id_respuesta?: string;
  identi_user?: string;
  autor?: string;
  mensaje?: string;
  fecha?: string;
  soportes?: SoporteNovedad[];
};

export type NovedadDetalle = {
  id?: string;
  _id?: string;
  titulo?: string;
  descripcion?: string;
  fecha?: string;
  fecha_registro?: string;
  estado?: string | number;
  autor?: string | { nombre_user?: string; identi_user?: string };
  tipo?: string;
  tipo_nombre?: string;
  categoria_nombre?: string;
  datos?: Record<string, string | string[] | { id?: string; nombre?: string }>;
  soportes?: SoporteNovedad[];
  destinatarios?: PersonaNovedad[];
  respuestas?: RespuestaNovedad[];
};

function fechaLegible(fecha?: string) {
  if (!fecha) return "No disponible";
  const valor = new Date(fecha);
  return Number.isNaN(valor.getTime()) ? fecha : new Intl.DateTimeFormat("es-CO", { dateStyle: "medium", timeStyle: "short" }).format(valor);
}

function nombreAutor(autor: NovedadDetalle["autor"]) {
  if (typeof autor === "string") return autor;
  return autor?.nombre_user || autor?.identi_user || "No disponible";
}

function textoDato(valor: string | string[] | { id?: string; nombre?: string }) {
  if (Array.isArray(valor)) return valor.join(", ");
  if (typeof valor === "object") return valor.nombre || valor.id || "—";
  return valor;
}

export default function DetalleNovedad({
  novedad,
  contexto = "propia",
  onResponder,
}: {
  novedad: NovedadDetalle;
  contexto?: "propia" | "recibida";
  onResponder?: (novedad: NovedadDetalle) => void;
}) {
  const [abierto, setAbierto] = useState(false);
  const titulo = novedad.titulo || novedad.tipo_nombre || "Detalle de novedad";
  const idNovedad = novedad._id || novedad.id;
  const autor = nombreAutor(novedad.autor);
  const fecha = novedad.fecha_registro || novedad.fecha;
  const soportes = novedad.soportes || [];
  const destinatarios = novedad.destinatarios || [];
  const respuestas = novedad.respuestas || [];

  return (
    <>
      <button type="button" className="btn-secondary small" onClick={() => setAbierto(true)}>Ver detalle</button>
      {abierto && (
        <div className="reusable-modal-backdrop" onMouseDown={() => setAbierto(false)}>
          <section className="reusable-modal reusable-modal-wide" role="dialog" aria-modal="true" aria-labelledby="titulo-detalle-novedad" onMouseDown={(event) => event.stopPropagation()}>
            <div className="panel-head">
              <div>
                <h3 id="titulo-detalle-novedad">{titulo}</h3>
                <p className="muted">Información completa de la novedad.</p>
              </div>
              <button className="btn-secondary small" onClick={() => setAbierto(false)} aria-label="Cerrar detalle">✕</button>
            </div>

            <div className="notice-detail-grid">
              <TarjetaInfo etiqueta="Tipo" valor={novedad.tipo_nombre || novedad.tipo || "No especificado"} />
              <TarjetaInfo etiqueta="Categoría" valor={novedad.categoria_nombre || "Sin categoría"} />
              <TarjetaInfo etiqueta="Autor" valor={autor} />
              <TarjetaInfo etiqueta="Fecha de registro" valor={fechaLegible(fecha)} />
              <TarjetaInfo etiqueta="Estado" valor={<EstadoNovedad estado={novedad.estado} />} />
              <TarjetaInfo etiqueta="Destinatarios" valor={destinatarios.length} />
            </div>

            <section className="notice-detail-section">
              <h4>Descripción e información registrada</h4>
              {novedad.descripcion && <p>{novedad.descripcion}</p>}
              {novedad.datos && Object.keys(novedad.datos).length > 0 ? (
                <dl className="notice-data-list">
                  {Object.entries(novedad.datos).map(([campo, valor]) => (
                    <div key={campo}><dt>{campo.replaceAll("_", " ")}</dt><dd>{textoDato(valor)}</dd></div>
                  ))}
                </dl>
              ) : !novedad.descripcion ? <p>No hay descripción disponible.</p> : null}
            </section>

            <section className="notice-detail-section">
              <h4>Destinatarios y lectura</h4>
              {destinatarios.length ? (
                <ul className="reusable-file-list">
                  {destinatarios.map((persona, index) => (
                    <li key={persona.identi_user || index}>
                      {persona.nombre_user || persona.nombre || persona.identi_user || "Usuario"} — {persona.leido ? "Leída" : "Sin leer"}
                    </li>
                  ))}
                </ul>
              ) : <p>No hay información de destinatarios disponible.</p>}
            </section>

            <section className="notice-detail-section">
              <h4>Archivos adjuntos ({soportes.length})</h4>
              {soportes.length ? <ul className="reusable-file-list">{soportes.map((archivo, index) => <ArchivoAdjunto key={archivo.nombre_guardado || index} archivo={archivo} idNovedad={idNovedad} />)}</ul> : <p>No hay archivos adjuntos.</p>}
            </section>

            <section className="notice-detail-section">
              <h4>Respuestas ({respuestas.length})</h4>
              {respuestas.length ? (
                <div className="notice-responses">
                  {respuestas.map((respuesta, index) => (
                    <article className="reusable-message" key={respuesta.id_respuesta || index}>
                      <strong>{respuesta.autor || respuesta.identi_user || "Usuario"}</strong>
                      <small>{fechaLegible(respuesta.fecha)}</small>
                      <p>{respuesta.mensaje || "Sin contenido"}</p>
                      {respuesta.soportes?.length ? <ul className="reusable-file-list">{respuesta.soportes.map((archivo, i) => <ArchivoAdjunto key={archivo.nombre_guardado || i} archivo={archivo} idNovedad={idNovedad} />)}</ul> : null}
                    </article>
                  ))}
                </div>
              ) : <p>Esta novedad todavía no tiene respuestas registradas.</p>}
            </section>

            {contexto === "recibida" && onResponder && (
              <div className="reusable-modal-actions">
                <button className="btn-primary" onClick={() => onResponder(novedad)}>Responder novedad</button>
              </div>
            )}
          </section>
        </div>
      )}
    </>
  );
}
