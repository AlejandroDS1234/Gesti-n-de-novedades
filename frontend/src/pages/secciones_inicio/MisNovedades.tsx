import { useSesion } from "../../api/sesion";
import {
  useNovedadesUsuario,
  type DatoNovedad,
} from "../../api/novedades";
import "../../css/inicio.css";

function mostrarDato(valor: DatoNovedad): string {
  if (Array.isArray(valor)) return valor.join(", ");
  if (typeof valor === "object") return valor.nombre;
  return valor;
}

function resumirDatos(datos: Record<string, DatoNovedad>): string {
  return Object.entries(datos)
    .filter(([, valor]) => {
      const texto = mostrarDato(valor).trim();
      return texto.length > 0;
    })
    .map(([campo, valor]) => `${campo.replaceAll("_", " ")}: ${mostrarDato(valor)}`)
    .join(" · ");
}

function mostrarFecha(fecha: string): string {
  const fechaConvertida = new Date(fecha);
  if (Number.isNaN(fechaConvertida.getTime())) return fecha;

  return new Intl.DateTimeFormat("es-CO", {
    dateStyle: "short",
    timeStyle: "short",
  }).format(fechaConvertida);
}

export default function MisNovedades() {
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
        <p className="muted">
          Comprueba tu conexión e inténtalo de nuevo.
        </p>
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
        <div className="table-wrap">
          <table className="notice-table">
            <thead>
              <tr>
                <th>Fecha de registro</th>
                <th>Tipo</th>
                <th>Categoría</th>
                <th>Información</th>
                <th>Evidencias</th>
              </tr>
            </thead>
            <tbody>
              {novedades.map((novedad) => (
                <tr key={novedad._id}>
                  <td>{mostrarFecha(novedad.fecha_registro)}</td>
                  <td>{novedad.tipo_nombre}</td>
                  <td>{novedad.categoria_nombre ?? "—"}</td>
                  <td className="table-description">
                    {resumirDatos(novedad.datos) || "Sin información adicional"}
                  </td>
                  <td>{novedad.soportes?.length ?? 0}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
