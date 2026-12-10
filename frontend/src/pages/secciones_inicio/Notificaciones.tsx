import { claseEstado, formatFecha } from "../../funciones generales";
import DetalleNovedad from "../../components/novedades/DetalleNovedad";
import type { NovedadDetalle } from "../../components/novedades/DetalleNovedad";
import "../../css/inicio.css";

type Notificacion = { id: string; titulo: string; descripcion: string; fecha: string; estado: string; autor?: string; tipo?: string; soportes?: { nombre_original?: string; nombre?: string; url?: string; tipo_mime?: string }[]; destinatarios?: { nombre?: string; identi_user?: string; leido?: boolean }[] };

export default function Notificaciones({ lista, onBorrar, onResponder }: { lista: Notificacion[]; onBorrar: () => void; onResponder?: (novedad: NovedadDetalle) => void }) {
  return <>
    <section className="panel">
      <div className="panel-head"><div><h3>Notificaciones</h3><p className="muted">Consulta los avisos relacionados con tus novedades.</p></div><div className="head-actions"><span className="count-badge">{lista.length} avisos</span>{lista.length > 0 && <button className="btn-secondary small" onClick={onBorrar}>Borrar todas</button>}</div></div>
      {lista.length === 0 ? <div className="empty-state"><h4>No tienes notificaciones</h4><p>Cuando recibas una notificación, aparecerá en esta sección.</p></div> : <div className="notif-list">{lista.map((n) => <article className="notif-item" key={n.id}><span className="notif-icon">✉</span><div className="notif-body"><div className="notif-title"><h4>{n.titulo}</h4><span className={claseEstado(n.estado)}>{n.estado}</span></div><p>{n.descripcion}</p><small>{formatFecha(n.fecha)}</small><div className="notif-detail-action"><DetalleNovedad novedad={n} contexto="recibida" onResponder={onResponder} /></div></div></article>)}</div>}
      <div className="info-banner">La lista actual de notificaciones todavía utiliza datos locales del navegador; su conexión con las notificaciones reales de MongoDB queda pendiente.</div>
    </section>
  </>;
}
