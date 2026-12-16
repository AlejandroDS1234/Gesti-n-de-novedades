import { useEffect } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import { useSesion } from "../../api/sesion";
import {
  useMarcarNovedadComoLeida,
  useNovedadRecibida,
} from "../../api/novedades";
import FormularioRespuestaNovedad from "../../components/novedades/FormularioRespuestaNovedad";
import DetalleNovedadCompartido from "../../components/novedades/DetalleNovedadCompartido";
import { PERMISOS, tienePermiso } from "../../utils/permisos";
import "../../css/inicio.css";

export default function DetalleNovedadRecibida() {
  const { id = "" } = useParams();
  const location = useLocation();
  const rutaBase = location.pathname.startsWith("/coordinador") ? "/coordinador" : "/instructor";
  const sesion = useSesion(["identi_user", "permisos"]);
  const identiUser = String(sesion.data?.data?.identi_user ?? "");
  const puedeResponder = tienePermiso(
    sesion.data?.data?.permisos,
    PERMISOS.responderNovedades,
  );
  const consulta = useNovedadRecibida(id, identiUser);
  const marcar = useMarcarNovedadComoLeida(identiUser);
  const novedad = consulta.data;
  const leida = Boolean(novedad?.destinatarios?.[0]?.leido);

  useEffect(() => {
    if (!novedad || leida || marcar.isPending || marcar.isSuccess || marcar.isError) return;
    const temporizador = window.setTimeout(() => marcar.mutate(id), 5000);
    return () => window.clearTimeout(temporizador);
  }, [id, leida, marcar.isError, marcar.isPending, marcar.isSuccess, marcar.mutate, novedad?._id]);

  if (sesion.isLoading || consulta.isLoading) {
    return <section className="panel">Cargando el detalle de la novedad...</section>;
  }

  if (sesion.isError || consulta.isError || !novedad) {
    return <section className="panel" role="alert">
      <h3>No se pudo abrir la novedad</h3>
      <p className="muted">{consulta.error instanceof Error
        ? consulta.error.message
        : "Comprueba que tengas permiso para consultar esta novedad."}</p>
      <Link className="btn-secondary detail-back-button" to={`${rutaBase}/novedades_recibidas`}>
        Volver a novedades recibidas
      </Link>
    </section>;
  }

  return <section className="panel">
    <div className="detail-back-row">
      <Link className="link-btn" to={`${rutaBase}/novedades_recibidas`}>← Volver a novedades recibidas</Link>
      <span className={`received-status ${leida ? "is-read" : "is-unread"}`}>{leida ? "Leída" : "No leída"}</span>
    </div>
    <DetalleNovedadCompartido novedad={novedad} contexto="recibida" />
    {puedeResponder && (
      <FormularioRespuestaNovedad idNovedad={id} identiUser={identiUser} />
    )}
    {!leida && <p className="detail-read-status" role="status">
      {marcar.isPending ? "Guardando la lectura..." : "Esta novedad se marcará como leída después de cinco segundos en esta página."}
    </p>}
    {marcar.isError && <div className="detail-read-error" role="alert">
      <span>{marcar.error.message || "No se pudo registrar la lectura."}</span>
      <button className="btn-secondary small" onClick={() => { marcar.reset(); marcar.mutate(id); }}>Reintentar</button>
    </div>}
    {leida && novedad.destinatarios?.[0]?.fecha_lectura && <p className="detail-read-status" role="status">
      Leída el {new Intl.DateTimeFormat("es-CO", { dateStyle: "long", timeStyle: "short" }).format(new Date(novedad.destinatarios[0].fecha_lectura))}
    </p>}
  </section>;
}
