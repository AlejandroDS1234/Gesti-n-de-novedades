import { Badge, EmptyState, PageHeader, StatCard } from "../components";

export default function ResultadoCarga({ go, resultado }) {
  if (!resultado) {
    return (
      <EmptyState
        title="Aún no hay una carga para mostrar"
        text="Sube un archivo de Excel y aquí verás cuántos usuarios se cargaron y cuáles se rechazaron."
        action={
          <button className="btn adm-btn-primary" onClick={() => go("carga")}>
            Cargar usuarios
          </button>
        }
      />
    );
  }

  const { archivo, total, cargados, rechazados, errores } = resultado;

  return (
    <>
      <PageHeader
        title="Resultado de la carga"
        subtitle={`Archivo: ${archivo}`}
        actions={
          <>
            <button className="btn btn-ghost" onClick={() => go("carga")}>Cargar otro archivo</button>
            <button className="btn adm-btn-primary" onClick={() => go("usuarios")}>Ver usuarios</button>
          </>
        }
      />

      <section className="grid grid-4">
        <StatCard icon="file" tone="blue" value={total} label="Filas procesadas" />
        <StatCard icon="check" tone="green" value={cargados.length} label="Usuarios cargados" />
        <StatCard icon="alert" tone="yellow" value={rechazados.length} label="Registros rechazados" />
        <StatCard icon="message" tone="cyan" value={errores.length} label="Errores encontrados" />
      </section>

      <section className="card">
        <h2 className="card-title">Usuarios cargados</h2>
        {cargados.length === 0 ? (
          <p className="adm-muted">Ninguna fila se pudo cargar. Revisa los errores y vuelve a intentarlo.</p>
        ) : (
          <div className="adm-table-wrap">
            <table>
              <thead>
                <tr><th>Fila</th><th>Documento</th><th>Nombre</th><th>Rol</th></tr>
              </thead>
              <tbody>
                {cargados.map((u) => (
                  <tr key={u.fila}>
                    <td>{u.fila}</td>
                    <td>{u.documento}</td>
                    <td>{u.nombre}</td>
                    <td><Badge>{u.rol}</Badge></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="card">
        <h2 className="card-title">Registros rechazados</h2>
        {rechazados.length === 0 ? (
          <p className="adm-muted">No se rechazó ningún registro.</p>
        ) : (
          <div className="adm-table-wrap">
            <table>
              <thead>
                <tr><th>Fila</th><th>Documento</th><th>Nombre</th><th>Motivo</th></tr>
              </thead>
              <tbody>
                {rechazados.map((r) => (
                  <tr key={r.fila}>
                    <td>{r.fila}</td>
                    <td>{r.documento || "—"}</td>
                    <td>{r.nombre}</td>
                    <td>{r.motivo}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="card">
        <h2 className="card-title">Errores encontrados</h2>
        {errores.length === 0 ? (
          <p className="adm-muted">No hay errores en el archivo.</p>
        ) : (
          <div className="adm-table-wrap">
            <table>
              <thead>
                <tr><th>Fila</th><th>Campo</th><th>Qué corregir</th></tr>
              </thead>
              <tbody>
                {errores.map((e, i) => (
                  <tr key={i}>
                    <td>{e.fila}</td>
                    <td>{e.campo}</td>
                    <td>{e.mensaje}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}
