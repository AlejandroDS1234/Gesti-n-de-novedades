export type OpcionFiltroNovedades = {
  valor: string;
  etiqueta: string;
};

export default function FiltrosNovedades({
  texto,
  onTexto,
  tipo,
  tipos,
  onTipo,
  categoria,
  categorias,
  onCategoria,
  filtroEstado,
  estados,
  onFiltroEstado,
}: {
  texto: string;
  onTexto: (valor: string) => void;
  tipo: string;
  tipos: string[];
  onTipo: (valor: string) => void;
  categoria: string;
  categorias: string[];
  onCategoria: (valor: string) => void;
  filtroEstado?: string;
  estados?: OpcionFiltroNovedades[];
  onFiltroEstado?: (valor: string) => void;
}) {
  return (
    <div className="notice-filters" role="search" aria-label="Filtros de novedades">
      <label className="notice-filter-field notice-filter-search">
        <span>Buscar</span>
        <input
          type="search"
          value={texto}
          onChange={(evento) => onTexto(evento.currentTarget.value)}
          placeholder="Tipo, categoría, persona o contenido"
        />
      </label>
      <label className="notice-filter-field">
        <span>Tipo</span>
        <select value={tipo} onChange={(evento) => onTipo(evento.currentTarget.value)}>
          <option value="todos">Todos los tipos</option>
          {tipos.map((opcion) => <option key={opcion} value={opcion}>{opcion}</option>)}
        </select>
      </label>
      <label className="notice-filter-field">
        <span>Categoría</span>
        <select value={categoria} onChange={(evento) => onCategoria(evento.currentTarget.value)}>
          <option value="todos">Todas las categorías</option>
          {categorias.map((opcion) => <option key={opcion} value={opcion}>{opcion}</option>)}
        </select>
      </label>
      {estados && onFiltroEstado && (
        <label className="notice-filter-field">
          <span>Estado</span>
          <select
            value={filtroEstado}
            onChange={(evento) => onFiltroEstado?.(evento.currentTarget.value)}
          >
            {estados.map((opcion) => (
              <option key={opcion.valor} value={opcion.valor}>{opcion.etiqueta}</option>
            ))}
          </select>
        </label>
      )}
    </div>
  );
}
