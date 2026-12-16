import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { useSesion } from "../../api/sesion";
import { useResumenInicio } from "../../api/novedades";
import TarjetaNovedad from "../../components/novedades/TarjetaNovedad";
import { PERMISOS, tienePermiso } from "../../utils/permisos";
import "../../css/inicio.css";

const mensajes = [
  "Más formación, más oportunidades.",
  "Registra tus novedades a tiempo.",
  "Tu centro te mantiene informado.",
];

export default function Inicio() {
  const [slide, setSlide] = useState(0);
  const location = useLocation();
  const rutaBase = `/${location.pathname.split("/")[1] || "aprendiz"}`;
  const sesion = useSesion(["identi_user", "nombre1_user", "permisos"]);
  const identiUser = String(sesion.data?.data?.identi_user ?? "");
  const permisos = sesion.data?.data?.permisos;
  const puedeCrear = tienePermiso(permisos, PERMISOS.crearNovedades);
  const puedeVerPropias = tienePermiso(permisos, PERMISOS.verNovedadesPropias);
  const puedeVerRecibidas = tienePermiso(permisos, PERMISOS.verNovedadesRecibidas);
  const resumen = useResumenInicio(identiUser);
  const datosResumen = resumen.data;
  const contextoUltimas = datosResumen?.contexto_ultimas;
  const rutaLista = contextoUltimas === "recibida"
    ? `${rutaBase}/novedades_recibidas`
    : `${rutaBase}/mis_novedades`;
  const tarjetas = [
    ...(puedeVerPropias
      ? [
          {
            icono: "▤",
            numero: datosResumen?.totales.registradas,
            texto: "Novedades registradas",
            destino: `${rutaBase}/mis_novedades`,
          },
          {
            icono: "✓",
            numero: datosResumen?.totales.respondidas,
            texto: "Novedades respondidas",
            destino: `${rutaBase}/mis_novedades?respuestas=con-respuestas`,
          },
        ]
      : []),
    ...(puedeVerRecibidas
      ? [
          {
            icono: "◉",
            numero: datosResumen?.totales.recibidas,
            texto: "Novedades recibidas",
            destino: `${rutaBase}/novedades_recibidas`,
          },
        ]
      : []),
  ];
  const nombre = sesion.data?.data?.nombre1_user || "Usuario";

  return (
    <>
      <section className="hero">
        <div className="hero-text">
          <h2>¡Hola, {nombre}!</h2>
          <p>Bienvenido al sistema de Gestión de Novedades del CBI Palmira.</p>
        </div>
        <div className="hero-image" aria-hidden="true" />
      </section>

      <section className={`stats-grid stats-grid-home stats-count-${tarjetas.length}`}>
        {tarjetas.map((tarjeta) => (
          <Link
            className="stat-card stat-card-link"
            key={tarjeta.texto}
            to={tarjeta.destino}
            aria-label={`Ver ${tarjeta.texto.toLocaleLowerCase("es-CO")}`}
          >
            <span className="stat-icon">{tarjeta.icono}</span>
            <strong>
              {sesion.isLoading || resumen.isLoading
                ? "…"
                : sesion.isError || resumen.isError
                  ? "—"
                  : tarjeta.numero ?? 0}
            </strong>
            <p>{tarjeta.texto}</p>
          </Link>
        ))}
      </section>

      <section className="help-banner">
        <span className="help-icon">✆</span>
        <div>
          <h3>¿Qué puedes hacer aquí?</h3>
          <p>Registra novedades, consulta su estado y mantente al tanto de las notificaciones de tu centro.</p>
        </div>
        {puedeCrear && (
          <Link
            className="help-arrow"
            to={`${rutaBase}/nueva_novedad`}
            aria-label="Registrar novedad"
          >
            →
          </Link>
        )}
      </section>

      <section className="home-grid">
        <article className="panel">
          <div className="panel-head">
            <div>
              <h3><span className="panel-icon">▤</span> Últimas novedades</h3>
            </div>
            {contextoUltimas && (
              <Link className="link-btn" to={rutaLista}>
                Ver todas →
              </Link>
            )}
          </div>

          {sesion.isLoading || resumen.isLoading ? (
            <p className="muted">Cargando tus novedades...</p>
          ) : sesion.isError || resumen.isError ? (
            <div className="empty-state" role="alert">
              <h4>No se pudo cargar el resumen</h4>
              <p>Comprueba tu conexión e inténtalo de nuevo.</p>
              <button className="btn-secondary" type="button" onClick={() => void resumen.refetch()}>
                Reintentar
              </button>
            </div>
          ) : datosResumen?.ultimas.length ? (
            <div className="received-list home-latest-list">
              {datosResumen.ultimas.map((novedad) => (
                <TarjetaNovedad
                  key={novedad._id}
                  novedad={novedad}
                  contexto={contextoUltimas === "recibida" ? "recibida" : "propia"}
                  rutaBase={rutaBase}
                  identiUser={identiUser}
                />
              ))}
            </div>
          ) : (
            <div className="empty-state">
              <h4>Aún no hay novedades</h4>
              <p>Cuando registres o recibas una, aparecerá aquí.</p>
              {puedeVerPropias && (
                <Link className="btn-primary" to={`${rutaBase}/nueva_novedad`}>
                  Registrar novedad
                </Link>
              )}
            </div>
          )}
        </article>

        <aside className="promo">
          <p className="promo-slogan">La formación<br />nos impulsa</p>
          <div className="promo-card">
            <span className="promo-icon">✦</span>
            <div><strong>CBI Palmira</strong><small>{mensajes[slide]}</small></div>
          </div>
          <div className="dots">
            {mensajes.map((_, indice) => (
              <button
                key={indice}
                className={indice === slide ? "dot active" : "dot"}
                onClick={() => setSlide(indice)}
                aria-label={`Mensaje ${indice + 1}`}
              />
            ))}
          </div>
        </aside>
      </section>
    </>
  );
}
// casi termiando :)