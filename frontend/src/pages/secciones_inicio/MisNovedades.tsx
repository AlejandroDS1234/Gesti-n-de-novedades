import { useMemo, useState } from "react";
import { useSesion } from "../../api/sesion";
import { useNovedadesUsuario, type DatoNovedad } from "../../api/novedades";
import DetalleNovedad from "../../components/novedades/DetalleNovedad";
import {
  CampoBusqueda,
  EstadoContenido,
  EstadoNovedad,
  Paginacion,
} from "../../components/novedades/ComponentesReutilizables";
import "../../css/inicio.css";

function mostrarDato(valor: DatoNovedad): string {
  if (Array.isArray(valor)) return valor.join(", ");
  if (typeof valor === "object") return valor.nombre;
  return valor;
}

function resumirDatos(datos: Record<string, DatoNovedad>): string {
  return Object.entries(datos)
    .filter(([, valor]) => mostrarDato(valor).trim().length > 0)
    .map(([campo, valor]) => `${campo.replaceAll("_", " ")}: ${mostrarDato(valor)}`)
    .join(" · ");
}

function mostrarFecha(fecha: string): string {
  const fechaConvertida = new Date(fecha);
  if (Number.isNaN(fechaConvertida.getTime())) return fecha;
  return new Intl.DateTimeFormat("es-CO", { dateStyle: "short", timeStyle: "short" }).format(fechaConvertida);
}

export default function MisNovedades() {
  const sesion = useSesion(["identi_user"]);
  const identiUser = String(sesion.data?.data?.identi_user ?? "");
  const consulta = useNovedadesUsuario(identiUser);
  const novedades = consulta.data ?? [];

  const [busqueda, setBusqueda] = useState("");
  const [tipo, setTipo] = useState("todos");
  const [estado, setEstado] = useState("todos");
  const [desde, setDesde] = useState("");
  const [hasta, setHasta] = useState("");
  const [orden, setOrden] = useState("recientes");
  const [pagina, setPagina] = useState(1);
  const porPagina = 6;

  const tipos = useMemo(() => [...new Set(novedades.map((n) => n.tipo_nombre).filter(Boolean))].sort(), [novedades]);
  const estados = useMemo(() => [...new Set(novedades.map((n) => String(n.estado ?? "Sin estado")))].sort(), [novedades]);

  const filtradas = useMemo(() => {
    const termino = busqueda.trim().toLocaleLowerCase("es-CO");
    const resultado = novedades.filter((novedad) => {
      const texto = `${novedad.tipo_nombre} ${novedad.categoria_nombre ?? ""} ${resumirDatos(novedad.datos)}`.toLocaleLowerCase("es-CO");
      const fecha = new Date(novedad.fecha_registro).getTime();
      const coincideBusqueda = !termino || texto.includes(termino);
      const coincideTipo = tipo === "todos" || novedad.tipo_nombre === tipo;
      const coincideEstado = estado === "todos" || String(novedad.estado ?? "Sin estado") === estado;
      const coincideDesde = !desde || (Number.isFinite(fecha) && fecha >= new Date(`${desde}T00:00:00`).getTime());
      const coincideHasta = !hasta || (Number.isFinite(fecha) && fecha <= new Date(`${hasta}T23:59:59`).getTime());
      return coincideBusqueda && coincideTipo && coincideEstado && coincideDesde && coincideHasta;
    });
    return resultado.sort((a, b) => {
      const diferencia = new Date(a.fecha_registro).getTime() - new Date(b.fecha_registro).getTime();
      return orden === "antiguas" ? diferencia : -diferencia;
    });
  }, [novedades, busqueda, tipo, estado, desde, hasta, orden]);

  const totalPaginas = Math.max(1, Math.ceil(filtradas.length / porPagina));
  const paginaActual = Math.min(pagina, totalPaginas);
  const visibles = filtradas.slice((paginaActual - 1) * porPagina, paginaActual * porPagina);

  const limpiarFiltros = () => {
    setBusqueda(""); setTipo("todos"); setEstado("todos"); setDesde(""); setHasta(""); setOrden("recientes"); setPagina(1);
  };

  if (sesion.isLoading || consulta.isLoading) {
    return <section className="panel"><EstadoContenido tipo="cargando" titulo="Cargando tus novedades" mensaje="Estamos consultando los registros asociados a tu usuario." /></section>;
  }

  if (sesion.isError || consulta.isError) {
    return <section className="panel"><EstadoContenido tipo="error" titulo="No se pudieron cargar tus novedades" mensaje="Comprueba tu conexión e inténtalo de nuevo." accion={<button className="btn-secondary" onClick={() => { void sesion.refetch(); void consulta.refetch(); }}>Reintentar</button>} /></section>;
  }

  return (
    <section className="panel">
      <div className="panel-head">
        <div><h3>Mis novedades</h3><p className="muted">Consulta, filtra y revisa las novedades que has registrado.</p></div>
        <span className="count-badge">{filtradas.length} de {novedades.length} registros</span>
      </div>

      <div className="toolbar novedades-toolbar">
        <CampoBusqueda valor={busqueda} onChange={(valor) => { setBusqueda(valor); setPagina(1); }} placeholder="Buscar por tipo o descripción..." />
        <select className="filter-select" value={tipo} onChange={(event) => { setTipo(event.currentTarget.value); setPagina(1); }} aria-label="Filtrar por tipo">
          <option value="todos">Todos los tipos</option>
          {tipos.map((item) => <option key={item} value={item}>{item}</option>)}
        </select>
        <select className="filter-select" value={estado} onChange={(event) => { setEstado(event.currentTarget.value); setPagina(1); }} aria-label="Filtrar por estado">
          <option value="todos">Todos los estados</option>
          {estados.map((item) => <option key={item} value={item}>{item}</option>)}
        </select>
        <select className="filter-select" value={orden} onChange={(event) => setOrden(event.currentTarget.value)} aria-label="Ordenar por fecha">
          <option value="recientes">Más recientes</option><option value="antiguas">Más antiguas</option>
        </select>
      </div>

      <div className="toolbar novedades-fechas">
        <label className="reusable-filter">Desde <input type="date" value={desde} onChange={(event) => { setDesde(event.currentTarget.value); setPagina(1); }} /></label>
        <label className="reusable-filter">Hasta <input type="date" value={hasta} min={desde || undefined} onChange={(event) => { setHasta(event.currentTarget.value); setPagina(1); }} /></label>
        <button className="btn-secondary small" onClick={limpiarFiltros}>Limpiar filtros</button>
      </div>

      {novedades.length === 0 ? (
        <EstadoContenido tipo="vacio" titulo="Aún no has registrado novedades" mensaje="Cuando registres una, aparecerá aquí." />
      ) : filtradas.length === 0 ? (
        <EstadoContenido tipo="vacio" titulo="No hay resultados" mensaje="Prueba cambiando los filtros o el texto de búsqueda." accion={<button className="btn-secondary" onClick={limpiarFiltros}>Quitar filtros</button>} />
      ) : (
        <>
          <div className="table-wrap">
            <table className="notice-table">
              <thead><tr><th>Fecha</th><th>Tipo / categoría</th><th>Información</th><th>Estado</th><th>Lectura</th><th>Respuestas</th><th>Detalle</th></tr></thead>
              <tbody>
                {visibles.map((novedad) => {
                  const destinatarios = novedad.destinatarios ?? [];
                  const leidos = destinatarios.filter((persona) => persona.leido).length;
                  const respuestas = novedad.respuestas ?? [];
                  return (
                    <tr key={novedad._id}>
                      <td>{mostrarFecha(novedad.fecha_registro)}</td>
                      <td><strong>{novedad.tipo_nombre}</strong><small>{novedad.categoria_nombre || "Sin categoría"}</small></td>
                      <td className="table-description">{resumirDatos(novedad.datos) || "Sin información adicional"}</td>
                      <td><EstadoNovedad estado={novedad.estado} /></td>
                      <td>{destinatarios.length ? `${leidos}/${destinatarios.length} leídas` : "Sin destinatarios"}</td>
                      <td>{respuestas.length}</td>
                      <td><DetalleNovedad novedad={novedad} /></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <Paginacion pagina={paginaActual} totalPaginas={totalPaginas} onCambiar={setPagina} />
        </>
      )}
    </section>
  );
}
