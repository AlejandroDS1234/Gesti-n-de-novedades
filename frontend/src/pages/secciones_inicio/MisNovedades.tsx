import { useMemo, useState } from "react";
import { ESTADOS, claseEstado, formatFecha } from "../../funciones generales";
import { CampoBusqueda, FiltroSelector, Paginacion, TablaDatos, usePaginacion } from "../../components/comunes";
import type { Columna } from "../../components/comunes";
import DetalleNovedad from "../../components/novedades/DetalleNovedad";
import type { NovedadDetalle } from "../../components/novedades/DetalleNovedad";
import "../../css/inicio.css";

type NovedadFila = {
  id: string;
  titulo: string;
  tipo: string;
  descripcion: string;
  fecha: string;
  prioridad: string;
  estado: string;
  autor?: string;
  soportes?: { nombre_original?: string; nombre?: string; url?: string; tipo_mime?: string }[];
  destinatarios?: { nombre?: string; identi_user?: string; leido?: boolean }[];
};

export default function MisNovedades({ novedades, onEstado, busquedaInicial, onEditar }: {
  novedades: NovedadFila[];
  onEstado: (id: string, estado: string) => void;
  busquedaInicial?: string;
  onEditar?: (novedad: NovedadDetalle) => void;
}) {
  const [busqueda, setBusqueda] = useState(busquedaInicial || "");
  const [filtro, setFiltro] = useState("");

  const filtradas = useMemo(() => novedades.filter((n) => {
    const texto = `${n.titulo} ${n.tipo} ${n.descripcion}`.toLowerCase();
    return texto.includes(busqueda.toLowerCase()) && (!filtro || n.estado === filtro);
  }), [novedades, busqueda, filtro]);
  const paginacion = usePaginacion(filtradas, 8);

  const columnas: Columna<NovedadFila>[] = [
    { key: "fecha", titulo: "Fecha", render: (n) => formatFecha(n.fecha) },
    { key: "tipo", titulo: "Tipo" },
    { key: "titulo", titulo: "Novedad", render: (n) => <><strong>{n.titulo}</strong><span className="table-description">{n.descripcion}</span></> },
    { key: "prioridad", titulo: "Prioridad", render: (n) => <span className={`priority ${(n.prioridad || "normal").toLowerCase()}`}>{n.prioridad || "No definida"}</span> },
    { key: "estado", titulo: "Estado", render: (n) => <select className={claseEstado(n.estado)} value={n.estado} onChange={(event) => onEstado(n.id, event.currentTarget.value)} aria-label={`Cambiar estado de ${n.titulo}`}>{ESTADOS.map((estado) => <option key={estado}>{estado}</option>)}</select> },
    { key: "detalle", titulo: "Detalle", render: (n) => <DetalleNovedad novedad={n} contexto="propia" onEditar={onEditar} /> },
  ];

  return <>
    <section className="panel">
      <div className="panel-head"><div><h3>Mis reportes</h3><p className="muted">Consulta y actualiza el estado de tus novedades.</p></div><span className="count-badge">{novedades.length} registros</span></div>
      <div className="toolbar"><CampoBusqueda value={busqueda} onChange={setBusqueda} placeholder="Buscar novedad..." /><FiltroSelector label="Estado" value={filtro} opciones={ESTADOS} onChange={setFiltro} /></div>
      <TablaDatos columnas={columnas} filas={paginacion.elementosPagina} vacio={novedades.length ? "No encontramos resultados. Prueba otra búsqueda o filtro." : "Aún no tienes novedades registradas."} />
      <Paginacion pagina={paginacion.pagina} totalPaginas={paginacion.totalPaginas} onCambiar={paginacion.cambiarPagina} />
    </section>
  </>;
}
