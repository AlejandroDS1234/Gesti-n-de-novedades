import { useEffect } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import { useSesion } from "../../api/sesion";
import {
  useMarcarRespuestasNovedadComoLeidas,
  useNovedadUsuario,
} from "../../api/novedades";
import DetalleNovedadCompartido from "../../components/novedades/DetalleNovedadCompartido";
import "../../css/inicio.css";

export default function DetalleNovedadPropia() {
  const { id = "" } = useParams();
  const location = useLocation();
  const rutaBase = location.pathname.startsWith("/aprendiz") ? "/aprendiz" : "/instructor";
  const sesion = useSesion(["identi_user"]);
  const identiUser = String(sesion.data?.data?.identi_user ?? "");
  const consulta = useNovedadUsuario(id, identiUser);
  const marcarRespuestas = useMarcarRespuestasNovedadComoLeidas(identiUser);
  const tieneRespuestasNuevas = Boolean(
    consulta.data?.respuestas?.some((respuesta) => respuesta.leida_por_autor !== true),
  );

  useEffect(() => {
    if (
      !consulta.data ||
      !tieneRespuestasNuevas ||
      marcarRespuestas.isPending ||
      marcarRespuestas.isSuccess ||
      marcarRespuestas.isError
    ) return;
    const temporizador = window.setTimeout(() => marcarRespuestas.mutate(id), 5000);
    return () => window.clearTimeout(temporizador);
  }, [
    id,
    tieneRespuestasNuevas,
    consulta.data?._id,
    marcarRespuestas.isPending,
    marcarRespuestas.isSuccess,
    marcarRespuestas.isError,
    marcarRespuestas.mutate,
  ]);

  if (sesion.isLoading || consulta.isLoading) {
    return <section className="panel">Cargando el detalle de tu novedad...</section>;
  }

  if (sesion.isError || consulta.isError || !consulta.data) {
    return <section className="panel" role="alert">
      <h3>No se pudo abrir tu novedad</h3>
      <p className="muted">{consulta.error instanceof Error
        ? consulta.error.message
        : "Comprueba que hayas registrado esta novedad."}</p>
      <Link className="btn-secondary detail-back-button" to={`${rutaBase}/mis_novedades`}>
        Volver a mis novedades
      </Link>
    </section>;
  }

  return <section className="panel">
    <div className="detail-back-row">
      <Link className="link-btn" to={`${rutaBase}/mis_novedades`}>← Volver a mis novedades</Link>
    </div>
    <DetalleNovedadCompartido novedad={consulta.data} contexto="propia" />
    {tieneRespuestasNuevas && (
      <p className="detail-read-status" role="status">
        {marcarRespuestas.isPending
          ? "Actualizando la notificación..."
          : "Esta respuesta se marcará como leída después de cinco segundos en esta página."}
      </p>
    )}
    {marcarRespuestas.isError && (
      <div className="detail-read-error" role="alert">
        <span>{marcarRespuestas.error.message || "No se pudo actualizar la notificación."}</span>
        <button
          className="btn-secondary small"
          type="button"
          onClick={() => {
            marcarRespuestas.reset();
            marcarRespuestas.mutate(id);
          }}
        >
          Reintentar
        </button>
      </div>
    )}
  </section>;
}
