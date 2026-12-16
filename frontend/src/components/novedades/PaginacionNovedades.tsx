export const NOVEDADES_POR_PAGINA = 8;

export default function PaginacionNovedades({
  total,
  pagina,
  onCambiar,
}: {
  total: number;
  pagina: number;
  onCambiar: (pagina: number) => void;
}) {
  const paginas = Math.max(1, Math.ceil(total / NOVEDADES_POR_PAGINA));
  const paginaActual = Math.min(pagina, paginas);
  const desde = total === 0 ? 0 : (paginaActual - 1) * NOVEDADES_POR_PAGINA + 1;
  const hasta = Math.min(paginaActual * NOVEDADES_POR_PAGINA, total);

  return (
    <footer className="notice-pagination">
      <span>{`Mostrando ${desde}-${hasta} de ${total}`}</span>
      <div className="notice-pagination-controls">
        <button
          className="btn-secondary small"
          type="button"
          disabled={paginaActual === 1}
          onClick={() => onCambiar(paginaActual - 1)}
        >
          Anterior
        </button>
        <span>Página {paginaActual} de {paginas}</span>
        <button
          className="btn-secondary small"
          type="button"
          disabled={paginaActual === paginas}
          onClick={() => onCambiar(paginaActual + 1)}
        >
          Siguiente
        </button>
      </div>
    </footer>
  );
}
