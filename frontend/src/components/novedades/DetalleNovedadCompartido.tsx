import { useEffect, useRef, useState } from "react";
import pdfWorker from "pdfjs-dist/build/pdf.worker.min.mjs?url";
import type { DatoNovedad, NovedadUsuario, SoporteNovedad } from "../../api/novedades";
import {
  catalogoTiposNovedad,
  selectorFichas,
} from "../../pages/registrar_novedad/formularios/catalogo_tipos_novedades";
import "../../css/inicio.css";
import { ROL_ID_INSTRUCTOR } from "../../utils/roles";

type ContextoNovedad = "recibida" | "propia";
type MetadatoCampo = { etiqueta: string; tipo: string; orden: number; ancho: boolean };

function mostrarFecha(fecha: string | null | undefined): string {
  if (!fecha) return "Sin fecha";
  const convertida = new Date(fecha);
  if (Number.isNaN(convertida.getTime())) return fecha;
  return new Intl.DateTimeFormat("es-CO", { dateStyle: "long", timeStyle: "short" }).format(convertida);
}

function mostrarDato(valor: unknown): string {
  if (Array.isArray(valor)) return valor.map((item) => mostrarDato(item)).join(", ");
  if (valor && typeof valor === "object") {
    const objeto = valor as { nombre?: unknown };
    return objeto.nombre == null ? JSON.stringify(valor) : String(objeto.nombre);
  }
  return valor == null ? "" : String(valor);
}

function mostrarValorDato(valor: DatoNovedad) {
  if (!Array.isArray(valor)) return mostrarDato(valor);
  return (
    <ul className="detail-data-options-list">
      {valor.map((opcion, indice) => (
        <li
          key={typeof opcion === "object" ? `${opcion.id}-${indice}` : `${opcion}-${indice}`}
        >
          {mostrarDato(opcion)}
        </li>
      ))}
    </ul>
  );
}

function etiquetaCampo(nombre: string): string {
  return nombre.replaceAll("_", " ").replace(/\s+/g, " ").trim()
    .replace(/^./, (letra) => letra.toLocaleUpperCase("es-CO"));
}

function metadatosDeCampos(novedad: NovedadUsuario): Map<string, MetadatoCampo> {
  const rol = catalogoTiposNovedad.find(
    (item) => item.id_rol === String(novedad.autor?.id_rol ?? ""),
  );
  const tipo = rol?.Tipos_novedad.find(
    (item) => item.id_tipo_novedad === String(novedad.id_tipo_novedad ?? ""),
  );
  const categoria = tipo?.categorias.find(
    (item) => item.id_categoria === String(novedad.id_categoria ?? ""),
  );
  const campos = [...(tipo?.campos_independientes ?? []), ...(categoria?.campos ?? [])];
  if (
    String(novedad.autor?.id_rol ?? "") === ROL_ID_INSTRUCTOR &&
    !campos.some((campo) => campo.fuenteOpciones === "fichas")
  ) {
    campos.unshift(selectorFichas());
  }
  return new Map(campos.map((campo, orden) => [campo.nombre, {
    etiqueta: campo.etiqueta,
    tipo: campo.tipo,
    orden,
    ancho: Boolean(campo.ancho || campo.tipo === "textarea" || campo.tipo === "checkbox-group"),
  }]));
}

function ordenarDatos(novedad: NovedadUsuario) {
  const metadatos = metadatosDeCampos(novedad);
  return Object.entries(novedad.datos ?? {})
    .map(([nombre, valor], ordenOriginal) => ({ nombre, valor, ordenOriginal, metadato: metadatos.get(nombre) }))
    .filter(({ valor }) => mostrarDato(valor).trim().length > 0)
    .sort((a, b) => (a.metadato?.orden ?? Number.MAX_SAFE_INTEGER)
      - (b.metadato?.orden ?? Number.MAX_SAFE_INTEGER) || a.ordenOriginal - b.ordenOriginal);
}

function tamanoArchivo(bytes: number | undefined): string {
  if (bytes === undefined) return "Tamaño no disponible";
  if (bytes < 1024) return `${bytes} bytes`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function extensionArchivo(nombre: string): string {
  return nombre.split(".").pop()?.toLocaleLowerCase("es-CO") ?? "";
}

function urlSoporte(contexto: ContextoNovedad, idNovedad: string, soporte: SoporteNovedad, preview = false): string {
  const raiz = contexto === "propia" ? "/api/mis_novedades" : "/api/novedades";
  const nombre = encodeURIComponent(soporte.nombre_guardado ?? "");
  const base = `${raiz}/${encodeURIComponent(idNovedad)}/soportes/${nombre}`;
  return preview ? `${base}?preview=1` : base;
}

function MiniaturaPdf({ url, nombre }: { url: string; nombre: string }) {
  const canvas = useRef<HTMLCanvasElement | null>(null);
  const [error, setError] = useState(false);
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    const controlador = new AbortController();
    let activo = true;
    let destruirCarga: (() => Promise<void>) | undefined;

    async function dibujarPrimeraPagina() {
      try {
        const respuesta = await fetch(url, { signal: controlador.signal });
        if (!respuesta.ok) throw new Error("No se pudo cargar la miniatura del PDF.");
        const pdfjs = await import("pdfjs-dist");
        pdfjs.GlobalWorkerOptions.workerSrc = pdfWorker;
        const archivo = await respuesta.arrayBuffer();
        const carga = pdfjs.getDocument({ data: archivo });
        destruirCarga = () => carga.destroy();
        const pdf = await carga.promise;
        const pagina = await pdf.getPage(1);
        const escala = Math.min(1, 320 / pagina.getViewport({ scale: 1 }).width);
        const vista = pagina.getViewport({ scale: escala });
        const elemento = canvas.current;
        const contexto = elemento?.getContext("2d");
        if (!elemento || !contexto || !activo) return;
        const pixelRatio = window.devicePixelRatio || 1;
        elemento.width = Math.ceil(vista.width * pixelRatio);
        elemento.height = Math.ceil(vista.height * pixelRatio);
        elemento.style.width = `${vista.width}px`;
        elemento.style.height = `${vista.height}px`;
        contexto.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
        await pagina.render({ canvas: elemento, canvasContext: contexto, viewport: vista }).promise;
        if (activo) setCargando(false);
      } catch {
        if (activo && !controlador.signal.aborted) {
          setError(true);
          setCargando(false);
        }
      }
    }

    void dibujarPrimeraPagina();
    return () => {
      activo = false;
      controlador.abort();
      void destruirCarga?.();
    };
  }, [url]);

  return error
    ? <div className="detail-support-file-preview"><span>PDF</span><small>Miniatura no disponible</small></div>
    : <div className="detail-support-pdf-thumb"><canvas ref={canvas} aria-label={`Primera página de ${nombre}`} />
        {cargando && <span className="detail-support-thumb-loading">Preparando miniatura...</span>}
      </div>;
}

function PrevisualizacionOfimatica({ extension, url }: { extension: string; url: string }) {
  const [mostrar, setMostrar] = useState(true);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState("");
  const [filas, setFilas] = useState<unknown[][]>([]);
  const contenedor = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!mostrar || extension === "doc") return;
    const controlador = new AbortController();
    let activo = true;
    setCargando(true);
    setError("");
    setFilas([]);

    async function cargarVistaPrevia() {
      try {
        const respuesta = await fetch(url, { signal: controlador.signal });
        if (!respuesta.ok) throw new Error("No se pudo cargar la vista previa.");
        const archivo = await respuesta.blob();
        if (extension === "docx") {
          const docxPreview = await import("docx-preview");
          if (activo && contenedor.current) {
            contenedor.current.replaceChildren();
            await docxPreview.renderAsync(archivo, contenedor.current);
          }
        } else {
          const XLSX = await import("xlsx");
          const libro = XLSX.read(await archivo.arrayBuffer(), { type: "array", sheetRows: 32 });
          const primeraHoja = libro.SheetNames[0];
          const datosHoja = primeraHoja ? libro.Sheets[primeraHoja] : undefined;
          const datos = datosHoja ? XLSX.utils.sheet_to_json<unknown[]>(datosHoja, {
            header: 1, defval: "", raw: false, blankrows: false,
          }) : [];
          if (activo) setFilas(datos.slice(0, 30).map((fila) => fila.slice(0, 12)));
        }
      } catch (vistaPreviaError) {
        if (activo && !controlador.signal.aborted) setError(
          vistaPreviaError instanceof Error ? vistaPreviaError.message : "No se pudo mostrar la vista previa.",
        );
      } finally {
        if (activo) setCargando(false);
      }
    }
    void cargarVistaPrevia();
    return () => {
      activo = false;
      controlador.abort();
      contenedor.current?.replaceChildren();
    };
  }, [extension, mostrar, url]);

  return <div className="detail-office-preview">
    <button className="link-btn" type="button" aria-expanded={mostrar} onClick={() => setMostrar((actual) => !actual)}>
      {mostrar ? "Ocultar vista previa" : "Vista previa"}
    </button>
    {mostrar && <div className="detail-office-preview-content">
      {extension === "doc" ? <p className="muted">El formato .doc antiguo no tiene vista previa local; descarga el archivo para abrirlo.</p> : <>
        {cargando && <p className="muted">Preparando vista previa...</p>}
        {error && <p className="form-error" role="alert">{error}</p>}
        {extension === "docx" ? <div className="detail-support-docx" ref={contenedor} /> : filas.length > 0 && <div className="detail-support-sheet-wrap"><table className="detail-support-sheet"><tbody>
          {filas.map((fila, indiceFila) => <tr key={`fila-${indiceFila}`}>{fila.map((celda, indiceCelda) => <td key={`celda-${indiceFila}-${indiceCelda}`}>{String(celda ?? "")}</td>)}</tr>)}
        </tbody></table></div>}
        {!cargando && !error && extension !== "docx" && filas.length === 0 && <p className="muted">La primera hoja no contiene filas para mostrar.</p>}
      </>}</div>}
  </div>;
}

function TarjetaSoporte({ contexto, idNovedad, soporte, onAbrir }: {
  contexto: ContextoNovedad; idNovedad: string; soporte: SoporteNovedad; onAbrir: () => void;
}) {
  const nombre = soporte.nombre_original || "Archivo adjunto";
  const extension = extensionArchivo(nombre);
  const esImagen = ["png", "jpg", "jpeg"].includes(extension);
  const esPdf = extension === "pdf";

  return <article className="detail-support-card">
    <button className="detail-support-open-hitbox" type="button" onClick={onAbrir} aria-label={`Ampliar vista previa de ${nombre}`} />
    {esImagen ? <img className="detail-support-image" src={urlSoporte(contexto, idNovedad, soporte, true)} alt={`Vista previa de ${nombre}`} loading="lazy" />
      : esPdf ? <MiniaturaPdf url={urlSoporte(contexto, idNovedad, soporte, true)} nombre={nombre} />
        : <div className="detail-support-file-preview" aria-label={`Archivo ${extension.toUpperCase()}`}><span>{extension.toUpperCase() || "FILE"}</span><small>Documento adjunto</small></div>}
    <div className="detail-support-info"><div><strong title={nombre}>{nombre}</strong><small>{tamanoArchivo(soporte.tamano_bytes)}</small></div>
      <a className="btn-secondary small" href={urlSoporte(contexto, idNovedad, soporte)} aria-label={`Descargar ${nombre}`}>Descargar</a>
    </div>
    <small className="detail-support-note">Haz clic en la tarjeta para ampliar la vista previa.</small>
    {extension === "doc" && <small className="detail-support-note">Este formato se descarga para abrirlo en su aplicación correspondiente.</small>}
  </article>;
}

function ModalSoporte({ contexto, idNovedad, soporte, onCerrar }: {
  contexto: ContextoNovedad; idNovedad: string; soporte: SoporteNovedad; onCerrar: () => void;
}) {
  const dialogo = useRef<HTMLDialogElement | null>(null);
  const nombre = soporte.nombre_original || "Archivo adjunto";
  const extension = extensionArchivo(nombre);
  const esImagen = ["png", "jpg", "jpeg"].includes(extension);
  const esPdf = extension === "pdf";
  const descarga = urlSoporte(contexto, idNovedad, soporte);
  const vista = urlSoporte(contexto, idNovedad, soporte, true);

  useEffect(() => {
    const elemento = dialogo.current;
    if (!elemento) return;
    if (!elemento.open) elemento.showModal();
    return () => { if (elemento.open) elemento.close(); };
  }, []);

  function cerrar() {
    if (dialogo.current?.open) dialogo.current.close();
    onCerrar();
  }

  return <dialog className="detail-viewer-dialog" ref={dialogo} aria-labelledby="adjunto-modal-titulo"
    onCancel={(evento) => { evento.preventDefault(); cerrar(); }}
    onClick={(evento) => { if (evento.target === evento.currentTarget) cerrar(); }}>
    <div className="detail-viewer-panel">
      <header className="detail-viewer-header"><div><h2 id="adjunto-modal-titulo">{nombre}</h2><small>{tamanoArchivo(soporte.tamano_bytes)}</small></div>
        <button className="detail-viewer-close" type="button" onClick={cerrar} autoFocus aria-label="Cerrar vista previa">×</button>
      </header>
      <div className="detail-viewer-content">
        {esImagen ? <img className="detail-viewer-image" src={vista} alt={`Vista previa de ${nombre}`} />
          : esPdf ? <iframe className="detail-viewer-pdf" src={vista} title={`Vista previa de ${nombre}`} />
            : ["docx", "xls", "xlsx"].includes(extension) ? <PrevisualizacionOfimatica extension={extension} url={descarga} />
              : <div className="detail-viewer-unavailable"><strong>Vista previa no disponible para .{extension || "archivo"}</strong><p>Descarga el archivo para abrirlo en la aplicación correspondiente.</p></div>}
      </div>
      <footer className="detail-viewer-footer"><a className="btn-primary" href={descarga}>Descargar archivo</a></footer>
    </div>
  </dialog>;
}

export default function DetalleNovedadCompartido({ novedad, contexto }: {
  novedad: NovedadUsuario; contexto: ContextoNovedad;
}) {
  const [soporteAbierto, setSoporteAbierto] = useState<SoporteNovedad | null>(null);
  const datos = ordenarDatos(novedad);
  const soportes = novedad.soportes ?? [];
  const esRecibida = contexto === "recibida";

  return <>
    <header className="detail-novedad-header">
      <div><p className="muted">{esRecibida ? "Novedad recibida" : "Novedad propia"}</p><h2>{novedad.tipo_nombre || "Novedad"}</h2>
        {novedad.categoria_nombre && <p>{novedad.categoria_nombre}</p>}</div>
      <time dateTime={novedad.fecha_registro}>{mostrarFecha(novedad.fecha_registro)}</time>
    </header>
    <div className="detail-novedad-meta">
      <span><strong>{esRecibida ? "Enviada por:" : "Registrada por:"}</strong> {esRecibida ? novedad.autor?.nombre_user || "Usuario" : "ti"}</span>
      {"estado" in novedad && novedad.estado != null && <span><strong>Estado:</strong> {novedad.estado}</span>}
    </div>
    <section className="detail-section" aria-labelledby="detalle-datos-titulo">
      <h3 id="detalle-datos-titulo">Información de la novedad</h3>
      {datos.length === 0 ? <p className="muted">Esta novedad no contiene campos adicionales.</p> : <dl className="detail-data-grid">
        {datos.map(({ nombre, valor, metadato }) => <div className={`detail-data-field${metadato?.ancho ? " is-wide" : ""}`} key={nombre}>
          <dt>{metadato?.etiqueta ?? etiquetaCampo(nombre)}</dt><dd>{mostrarValorDato(valor)}</dd>
        </div>)}
      </dl>}
    </section> 
    {novedad.respuestas?.length ? (
      <section className="detail-section" aria-labelledby="detalle-respuestas-titulo">
        <div className="detail-section-heading">
          <h3 id="detalle-respuestas-titulo">Respuestas</h3>
          <span className="count-badge">{novedad.respuestas?.length ?? 0}</span>
        </div>
        <div className="notice-replies-list">
          {novedad.respuestas.map((respuesta) => (
            <article className="notice-reply" key={respuesta.id_respuesta}>
              <header>
                <strong>{respuesta.nombre_user || "Equipo de seguimiento"}</strong>
                <time dateTime={respuesta.fecha}>{mostrarFecha(respuesta.fecha)}</time>
              </header>
              {!respuesta.leida_por_autor && contexto === "propia" && (
                <span className="notice-reply-unread">Respuesta sin leer</span>
              )}
              <p>{respuesta.mensaje}</p>
            </article>
          ))}
        </div>
      </section>
    ) : null}
    {soportes.length > 0 && (
      <section className="detail-section" aria-labelledby="detalle-soportes-titulo">
        <div className="detail-section-heading"><div><h3 id="detalle-soportes-titulo">Archivos adjuntos</h3></div>
          <span className="count-badge">{soportes.length} archivos</span></div>
        <div className="detail-support-grid">
          {soportes.map((soporte, indice) => <TarjetaSoporte key={soporte.nombre_guardado ?? `${soporte.nombre_original}-${indice}`}
            contexto={contexto} idNovedad={novedad._id} soporte={soporte} onAbrir={() => setSoporteAbierto(soporte)} />)}
        </div>
      </section>
    )}
    {soporteAbierto && <ModalSoporte contexto={contexto} idNovedad={novedad._id} soporte={soporteAbierto} onCerrar={() => setSoporteAbierto(null)} />}
  </>;
}
