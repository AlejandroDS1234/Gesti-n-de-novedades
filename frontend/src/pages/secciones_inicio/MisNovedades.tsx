import { useLocation } from "react-router-dom";
import { useSesion } from "../../api/sesion";
import { useNovedadesUsuario } from "../../api/novedades";
import TarjetaNovedad from "../../components/novedades/TarjetaNovedad";
import "../../css/inicio.css";

export default function MisNovedades() {
  const location = useLocation();
  const rutaBase = location.pathname.startsWith("/aprendiz")
    ? "/aprendiz"
    : "/instructor";
  const sesion = useSesion(["identi_user"]);
  const identiUser = String(sesion.data?.data?.identi_user ?? "");
  const consulta = useNovedadesUsuario(identiUser);
  const novedades = consulta.data ?? [];

  if (sesion.isLoading || consulta.isLoading) {
    return <section className="panel">Cargando tus novedades...</section>;
  }

  if (sesion.isError || consulta.isError) {
    return (
      <section className="panel" role="alert">
        <h3>No se pudieron cargar tus novedades</h3>
        <p className="muted">Comprueba tu conexión e inténtalo de nuevo.</p>
        <button className="btn-secondary" onClick={() => consulta.refetch()}>
          Reintentar
        </button>
      </section>
    );
  }

  return (
    <section className="panel">
      <div className="panel-head">
        <div>
          <h3>Mis novedades</h3>
          <p className="muted">Novedades que has registrado.</p>
        </div>
        <span className="count-badge">{novedades.length} registros</span>
      </div>

      {novedades.length === 0 ? (
        <div className="empty-state">
          <h4>Aún no has registrado novedades</h4>
          <p>Cuando registres una, aparecerá aquí.</p>
        </div>
      ) : (
        <div className="received-list">
          {novedades.map((novedad) => (
            <TarjetaNovedad
              key={novedad._id}
              novedad={novedad}
              contexto="propia"
              rutaBase={rutaBase}
              identiUser={identiUser}
            />
          ))}
        </div>
      )}
    </section>
  );
}
