import { Link, useLocation, useParams } from "react-router-dom";
import { useSesion } from "../../api/sesion";
import { useNovedadUsuario } from "../../api/novedades";
import DetalleNovedadCompartido from "../../components/novedades/DetalleNovedadCompartido";
import "../../css/inicio.css";

export default function DetalleNovedadPropia() {
  const { id = "" } = useParams();
  const location = useLocation();
  const rutaBase = location.pathname.startsWith("/aprendiz") ? "/aprendiz" : "/instructor";
  const sesion = useSesion(["identi_user"]);
  const identiUser = String(sesion.data?.data?.identi_user ?? "");
  const consulta = useNovedadUsuario(id, identiUser);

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
  </section>;
}
