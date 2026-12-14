import { getResumen } from "../api";
import { Badge, BarList, Donut, EmptyState, PageHeader, StatCard, useAsync } from "../components";

export default function Dashboard() {
  const { data, error, loading } = useAsync(getResumen, []);

  if (loading) return <p className="adm-muted">Cargando el tablero…</p>;
  if (error) return <EmptyState title="No pudimos cargar el tablero" text={error} />;

  const { totales, porAmbiente, porInstructor, porFicha, ultimas } = data;
  const totalDestinatarios = totales.leidas + totales.sinLeer;
  const pctLeidas = totalDestinatarios
    ? Math.round((totales.leidas / totalDestinatarios) * 100)
    : 0;

  return (
    <>
      <PageHeader
        title="Tablero de gestión de novedades"
        subtitle="Indicadores de novedades de aprendices, instructores y ambientes del CBI Palmira."
      />

      <section className="grid grid-4">
        <StatCard icon="file" tone="blue" value={totales.registradas} label="Novedades registradas" />
        <StatCard icon="eye" tone="yellow" value={totales.sinLeer} label="Destinatarios sin leer" />
        <StatCard icon="check" tone="cyan" value={totales.leidas} label="Destinatarios que leyeron" />
        <StatCard icon="message" tone="green" value={totales.respondidas} label="Respondidas" />
      </section>

      <section className="grid grid-3">
        <BarList title="Novedades por ambiente" items={porAmbiente} />
        <BarList title="Instructores que más novedades generan" items={porInstructor} />
        <BarList title="Novedades por ficha" items={porFicha} />
      </section>

      <section className="grid grid-bottom">
        <div className="card">
          <h2 className="card-title">Lecturas de destinatarios</h2>
          <Donut percent={pctLeidas} caption="leídas" />
          <ul className="legend">
            <li><i className="adm-dot adm-dot-accent" /> Leído · {totales.leidas}</li>
            <li><i className="adm-dot adm-dot-yellow" /> Pendiente de lectura · {totales.sinLeer}</li>
          </ul>
          <p className="adm-muted adm-small">Respondidas por coordinadores · {totales.respondidas}</p>
        </div>

        <div className="card">
          <h2 className="card-title">Últimas novedades</h2>
          <div className="adm-table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Fecha</th>
                  <th>Tipo</th>
                  <th>Generador</th>
                  <th>Destinatario</th>
                  <th>Estado</th>
                </tr>
              </thead>
              <tbody>
                {ultimas.map((n, i) => (
                  <tr key={i}>
                    <td>{n.fecha}</td>
                    <td>{n.tipo}</td>
                    <td>{n.generador}</td>
                    <td>{n.destinatario}</td>
                    <td><Badge>{n.estado === "sin leer" ? "Sin leer" : n.estado === "respondida" ? "Respondida" : "Leída"}</Badge></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </>
  );
}
