import type { ReactNode } from "react";

export function EstadoNovedad({ estado }: { estado?: string | number | null }) {
  const texto = estado === undefined || estado === null || estado === "" ? "Sin estado" : String(estado);
  const clase = texto.toLocaleLowerCase("es-CO").replaceAll(" ", "-");
  return <span className={`status-indicator tag ${clase}`}>{texto}</span>;
}

export function TarjetaInfo({ etiqueta, valor }: { etiqueta: string; valor: ReactNode }) {
  return <div className="reusable-info-card"><small>{etiqueta}</small><strong>{valor || "—"}</strong></div>;
}

export function EstadoContenido({
  tipo,
  titulo,
  mensaje,
  accion,
}: {
  tipo: "cargando" | "error" | "vacio";
  titulo: string;
  mensaje: string;
  accion?: ReactNode;
}) {
  return (
    <div className={`empty-state reusable-content-state ${tipo}`} role={tipo === "error" ? "alert" : "status"}>
      <h4>{titulo}</h4>
      <p>{mensaje}</p>
      {accion}
    </div>
  );
}

export function Paginacion({
  pagina,
  totalPaginas,
  onCambiar,
}: {
  pagina: number;
  totalPaginas: number;
  onCambiar: (pagina: number) => void;
}) {
  if (totalPaginas <= 1) return null;
  return (
    <nav className="reusable-pagination" aria-label="Paginación de novedades">
      <button className="btn-secondary small" disabled={pagina <= 1} onClick={() => onCambiar(pagina - 1)}>Anterior</button>
      <span>Página {pagina} de {totalPaginas}</span>
      <button className="btn-secondary small" disabled={pagina >= totalPaginas} onClick={() => onCambiar(pagina + 1)}>Siguiente</button>
    </nav>
  );
}

export function ModalConfirmacion({
  abierto,
  titulo,
  mensaje,
  textoConfirmar = "Confirmar",
  onCancelar,
  onConfirmar,
}: {
  abierto: boolean;
  titulo: string;
  mensaje: string;
  textoConfirmar?: string;
  onCancelar: () => void;
  onConfirmar: () => void;
}) {
  if (!abierto) return null;
  return (
    <div className="reusable-modal-backdrop" onMouseDown={onCancelar}>
      <section className="reusable-modal" role="alertdialog" aria-modal="true" aria-labelledby="confirmacion-titulo" onMouseDown={(event) => event.stopPropagation()}>
        <h3 id="confirmacion-titulo">{titulo}</h3>
        <p>{mensaje}</p>
        <div className="reusable-modal-actions">
          <button className="btn-secondary" onClick={onCancelar}>Cancelar</button>
          <button className="btn-primary" onClick={onConfirmar}>{textoConfirmar}</button>
        </div>
      </section>
    </div>
  );
}

export function CampoBusqueda({
  valor,
  onChange,
  placeholder = "Buscar...",
}: {
  valor: string;
  onChange: (valor: string) => void;
  placeholder?: string;
}) {
  return (
    <label className="search-box reusable-filter">
      <span aria-hidden="true">⌕</span>
      <input value={valor} onChange={(event) => onChange(event.currentTarget.value)} placeholder={placeholder} aria-label={placeholder} />
    </label>
  );
}
