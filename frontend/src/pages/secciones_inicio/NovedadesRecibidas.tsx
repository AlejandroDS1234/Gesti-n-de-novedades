import { useLocation } from "react-router-dom";
import { useSesion } from "../../api/sesion";
import {
  useContadorNovedadesNoLeidas,
  useNovedadesRecibidas,
} from "../../api/novedades";
import TarjetaNovedad from "../../components/novedades/TarjetaNovedad";
import { estaLeida } from "../../utils/novedades";
import "../../css/inicio.css";

export default function NovedadesRecibidas() {
  const location = useLocation();
  const sesion = useSesion(["identi_user"]);
  const identiUser = String(sesion.data?.data?.identi_user ?? "");
  const consulta = useNovedadesRecibidas(identiUser);
  const contadorNoLeidas = useContadorNovedadesNoLeidas(identiUser);
  const rutaBase = location.pathname.startsWith("/coordinador")
    ? "/coordinador"
    : "/instructor";
  const novedades = consulta.data ?? [];
  const noLeidas = novedades.filter((novedad) => !estaLeida(novedad));
  const leidas = novedades.filter(estaLeida);
  const cantidadSinLeer = contadorNoLeidas.data ?? noLeidas.length;

  if (sesion.isLoading || consulta.isLoading) {
    return <section className="panel">Cargando novedades recibidas...</section>;
  }

  if (sesion.isError || consulta.isError) {
    return (
      <section className="panel" role="alert">
        <h3>No se pudieron cargar las novedades recibidas</h3>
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
          <h3>Novedades recibidas</h3>
          <p className="muted">Revisa las novedades que te enviaron.</p>
        </div>
        <span className="count-badge">{cantidadSinLeer} sin leer</span>
      </div>

      {novedades.length === 0 ? (
        <div className="empty-state">
          <h4>No tienes novedades recibidas</h4>
          <p>Cuando te envíen una novedad, aparecerá aquí.</p>
        </div>
      ) : (
        <div className="received-groups">
          {noLeidas.length > 0 && (
            <section aria-labelledby="novedades-no-leidas">
              <h4 className="received-group-title" id="novedades-no-leidas">
                No leídas ({noLeidas.length})
              </h4>
              <div className="received-list">
                {noLeidas.map((novedad) => (
                  <TarjetaNovedad
                    key={novedad._id}
                    novedad={novedad}
                    contexto="recibida"
                    rutaBase={rutaBase}
                    identiUser={identiUser}
                  />
                ))}
              </div>
            </section>
          )}

          {leidas.length > 0 && (
            <section aria-labelledby="novedades-leidas">
              <h4 className="received-group-title" id="novedades-leidas">
                Leídas ({leidas.length})
              </h4>
              <div className="received-list">
                {leidas.map((novedad) => (
                  <TarjetaNovedad
                    key={novedad._id}
                    novedad={novedad}
                    contexto="recibida"
                    rutaBase={rutaBase}
                    identiUser={identiUser}
                  />
                ))}
              </div>
            </section>
          )}
        </div>
      )}
    </section>
  );
}
