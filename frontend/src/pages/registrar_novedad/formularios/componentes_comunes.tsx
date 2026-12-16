import { useRef, useState, type FormEvent, type ReactNode } from "react";
import { useOpcionesNovedad } from "../../../api/novedades";
import {
  fuentesOpciones,
  type CampoNovedad,
  type FuenteOpciones,
  type OpcionCampo,
} from "./catalogo_tipos_novedades";

export type ValoresFormulario = Record<string, string | string[]>;

export function FormularioNovedad({
  ariaLabel,
  children,
  onSubmit,
}: {
  ariaLabel: string;
  children: ReactNode;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
}) {
  return (
    <form className="notice-form" aria-label={ariaLabel} onSubmit={onSubmit}>
      <div className="form-grid">{children}</div>
    </form>
  );
}

function ControlDinamico({
  campo,
  fuente,
  padreId,
  value,
  onChange, 
}: {
  campo: CampoNovedad;
  fuente: FuenteOpciones;
  padreId?: string;
  value: string | string[];
  onChange: (value: string | string[]) => void;
}) {
  const consulta = useOpcionesNovedad(fuente, padreId);
  const opciones = consulta.data ?? [];
  const configuracion = fuentesOpciones[fuente];
  const requierePadre = configuracion.requierePadre;
  const nombrePadre = configuracion.nombrePadre ?? "el elemento relacionado";

  if (campo.tipo === "checkbox-group") {
    const seleccionados = Array.isArray(value) ? value : [];
    const todasSeleccionadas = opciones.length > 0 && seleccionados.length === opciones.length;

    if (requierePadre && !padreId) return <small>Selecciona primero {nombrePadre}.</small>;
    if (consulta.isLoading) return <small>Cargando opciones...</small>;
    if (consulta.isError) return <small role="alert">No se pudieron cargar las opciones.</small>;
    if (!opciones.length) return <small>No hay opciones disponibles.</small>;

    const cambiarSeleccion = (id: string, marcado: boolean) => {
      onChange(marcado
        ? [...seleccionados, id]
        : seleccionados.filter((seleccionado) => seleccionado !== id));
    };

    return (
      <div className="field-checklist" role="group" aria-label={campo.etiqueta}>
        {campo.permitirTodas && (
          <label className="field-checklist-option field-checklist-all">
            <input
              type="checkbox"
              checked={todasSeleccionadas}
              onChange={(event) => onChange(event.currentTarget.checked ? opciones.map((opcion) => opcion.id) : [])}
            />
            <span>Todas mis fichas</span>
          </label>
        )}
        <div className="field-checklist-scroll">
          {opciones.map((opcion, index) => (
            <label className="field-checklist-option" key={opcion.id}>
              <input
                type="checkbox"
                name={campo.nombre}
                value={opcion.id}
                checked={seleccionados.includes(opcion.id)}
                required={campo.requerido && index === 0 && seleccionados.length === 0}
                onChange={(event) => cambiarSeleccion(opcion.id, event.currentTarget.checked)}
              />
              <span>{opcion.nombre}</span>
            </label>
          ))}
        </div>
        <small>{seleccionados.length} seleccionada(s) de {opciones.length}</small>
      </div>
    );
  }

  const deshabilitado = (requierePadre && !padreId) || consulta.isLoading || consulta.isError;

  return (
    <>
      <select
        name={campo.nombre}
        value={typeof value === "string" ? value : ""}
        required={campo.requerido}
        disabled={deshabilitado}
        onChange={(event) => onChange(event.currentTarget.value)}
      >
        <option value="">
          {consulta.isLoading ? "Cargando..." : `Seleccionar ${campo.etiqueta.toLocaleLowerCase()}...`}
        </option>
        {opciones.map((opcion: OpcionCampo) => (
          <option key={opcion.id} value={opcion.id}>{opcion.nombre}</option>
        ))}
      </select>
      {consulta.isError && <small role="alert">No se pudieron cargar las opciones.</small>}
      {!consulta.isLoading && !consulta.isError && opciones.length === 0 && (
        <small>No hay opciones disponibles.</small>
      )}
      {requierePadre && !padreId && (
        <small>Selecciona primero {nombrePadre}.</small>
      )}
    </>
  );
}

export function CampoFormulario({
  campo,
  valores,
  onChange,
}: {
  campo: CampoNovedad;
  valores: ValoresFormulario;
  onChange: (nombre: string, value: string | string[]) => void;
}) {
  const clase = campo.ancho || campo.tipo === "textarea" || campo.tipo === "checkbox-group" ? "field field-wide" : "field";
  const requerido = campo.requerido ?? false;
  const minLengthCondicional = campo.minLengthCuando &&
    valores[campo.minLengthCuando.campo] === campo.minLengthCuando.valor
    ? campo.minLengthCuando.minimo
    : undefined;
  const minLength = Math.max(campo.minLength ?? 0, minLengthCondicional ?? 0) || undefined;
  const valorCondicional = campo.visibleCuando && valores[campo.visibleCuando.campo];
  if (campo.visibleCuando && valorCondicional !== campo.visibleCuando.valor) return null;

  const padreId = campo.dependeDe ? valores[campo.dependeDe] : undefined;
  const value = valores[campo.nombre] ?? (campo.tipo === "checkbox-group" ? [] : "");

  if (campo.tipo === "checkbox-group" && campo.fuenteOpciones) {
    return (
      <fieldset className={clase}>
        <legend>{requerido && <span className="required">*</span>} {campo.etiqueta}</legend>
        <ControlDinamico
          campo={campo}
          fuente={campo.fuenteOpciones}
          padreId={typeof padreId === "string" ? padreId : undefined}
          value={value}
          onChange={(nuevoValor) => onChange(campo.nombre, nuevoValor)}
        />
      </fieldset>
    );
  }

  return (
    <label className={clase}>
      <p>{requerido && <span className="required">*</span>} {campo.etiqueta}</p>
      {campo.fuenteOpciones ? (
        <ControlDinamico
          campo={campo}
          fuente={campo.fuenteOpciones}
          padreId={typeof padreId === "string" ? padreId : undefined}
          value={value}
          onChange={(nuevoValor) => onChange(campo.nombre, nuevoValor)}
        />
      ) : campo.tipo === "textarea" ? (
        <textarea
          name={campo.nombre}
          placeholder={campo.placeholder}
          required={requerido}
          minLength={minLength}
          maxLength={campo.maxLength}
          value={typeof value === "string" ? value : ""}
          onChange={(event) => onChange(campo.nombre, event.currentTarget.value)}
        />
      ) : campo.tipo === "select" ? (
        <select
          name={campo.nombre}
          required={requerido}
          value={typeof value === "string" ? value : ""}
          onChange={(event) => onChange(campo.nombre, event.currentTarget.value)}
        >
          <option value="">Seleccionar...</option>
          {campo.opciones?.map((opcion) => (
            <option key={opcion.id} value={opcion.id}>{opcion.nombre}</option>
          ))}
        </select>
      ) : (
        <input
          type={campo.tipo}
          name={campo.nombre}
          placeholder={campo.placeholder}
          required={requerido}
          minLength={minLength}
          min={campo.min}
          max={campo.max}
          value={typeof value === "string" ? value : ""}
          onChange={(event) => onChange(campo.nombre, event.currentTarget.value)}
        />
      )}
    </label>
  );
}

export function CampoSoporte({
  archivos,
  onChangeArchivos,
}: {
  archivos: File[];
  onChangeArchivos: (archivos: File[]) => void;
}) {
  const maximoArchivos = 3;
  const tamanoMaximoArchivo = 5 * 1024 * 1024;
  const tamanoMaximoTotal = 15 * 1024 * 1024;
  const inputRef = useRef<HTMLInputElement>(null);
  const [mensajeError, setMensajeError] = useState("");
  const [validando, setValidando] = useState(false);
  const accept = ".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png";

  async function agregarArchivos(seleccion: FileList | null) {
    const nuevosArchivos = Array.from(seleccion ?? []);
    if (!nuevosArchivos.length) return;

    const clavesExistentes = new Set(
      archivos.map((archivo) => `${archivo.name}:${archivo.size}:${archivo.lastModified}`),
    );
    const sinDuplicados = nuevosArchivos.filter((archivo) => {
      const clave = `${archivo.name}:${archivo.size}:${archivo.lastModified}`;
      if (clavesExistentes.has(clave)) return false;
      clavesExistentes.add(clave);
      return true;
    });

    setValidando(true);
    try {
      for (const archivo of sinDuplicados) {
        const extension = archivo.name.split(".").pop()?.toLocaleLowerCase();
        const bytes = new Uint8Array(await archivo.slice(0, 8).arrayBuffer());
        const esPdf = extension === "pdf" && new TextDecoder().decode(bytes.slice(0, 5)) === "%PDF-";
        const esPng = extension === "png" && bytes.join(",") === "137,80,78,71,13,10,26,10";
        const esJpg = ["jpg", "jpeg"].includes(extension ?? "") && bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255;
        if (!(esPdf || esPng || esJpg)) {
          setMensajeError(`${archivo.name} necesita extension y contenido PDF, JPG o PNG validos.`);
          return;
        }
      }

    const archivoGrande = sinDuplicados.find(
      (archivo) => archivo.size > tamanoMaximoArchivo,
    );
    if (archivoGrande) {
      setMensajeError(archivoGrande.name + " supera el maximo de 5 MB.");
      return;
    }
    if (archivos.length + sinDuplicados.length > maximoArchivos) {
      setMensajeError("Puedes adjuntar como maximo " + maximoArchivos + " archivos.");
      return;
    }
    const tamanoTotal = [...archivos, ...sinDuplicados].reduce(
      (total, archivo) => total + archivo.size,
      0,
    );
    if (tamanoTotal > tamanoMaximoTotal) {
      setMensajeError("Los archivos no pueden superar 15 MB en total.");
      return;
    }

    onChangeArchivos([...archivos, ...sinDuplicados]);
    setMensajeError("");
    } finally {
      setValidando(false);
    }
  }

  return (
    <div className="field field-wide support-uploader">
      <div className="support-heading">
        <p><span className="required">*</span> Soportes o evidencias</p>
        <span className="support-count">{archivos.length}/{maximoArchivos}</span>
      </div>
      <div className="support-picker">
        <input
          ref={inputRef}
          className="support-file-input"
          type="file"
          accept={accept}
          multiple
          onChange={(event) => {
            void agregarArchivos(event.currentTarget.files);
            event.currentTarget.value = "";
          }}
        />
        <div className="support-picker-copy">
          <strong>Adjunta archivos a tu novedad</strong>
          <small>Puedes abrir el selector varias veces; cada selección se agrega a la lista.</small>
        </div>
        <button
          className="btn-secondary"
          type="button"
          disabled={validando}
          onClick={() => inputRef.current?.click()}
        >
          {validando ? "Validando archivos..." : "+ Agregar archivos"}
        </button>
      </div>

      {archivos.length > 0 ? (
        <ul className="support-file-list" aria-label="Archivos adjuntos">
          {archivos.map((archivo, indice) => (
            <li
              className="support-file-item"
              key={`${archivo.name}:${archivo.size}:${archivo.lastModified}:${indice}`}
            >
              <span className="support-file-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="none">
                  <path d="M8 12.5 13.8 6.7a3.2 3.2 0 0 1 4.5 4.5l-8.1 8.1a5 5 0 0 1-7.1-7.1l8.1-8.1" />
                  <path d="m6.6 13.9 7.2-7.2" />
                </svg>
              </span>
              <span className="support-file-details">
                <strong title={archivo.name}>{archivo.name}</strong>
                <small>{(archivo.size / (1024 * 1024)).toFixed(2)} MB</small>
              </span>
              <button
                className="support-file-remove"
                type="button"
                aria-label={`Quitar ${archivo.name}`}
                onClick={() => {
                  onChangeArchivos(archivos.filter((_, indiceArchivo) => indiceArchivo !== indice));
                  setMensajeError("");
                }}
              >
                Quitar
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="support-empty">Todavía no has agregado archivos.</p>
      )}

      {mensajeError && <small className="support-error" role="alert">{mensajeError}</small>}
      <small>
        Obligatorio. Hasta {maximoArchivos} archivos, maximo 5 MB cada uno (15 MB en total).
        Formatos permitidos: PDF, JPG o PNG; se verifica extension y contenido.
      </small>
    </div>
  );
}
