import type { FormEvent, ReactNode } from "react";
import { useOpcionesNovedad } from "../../../api/opciones_novedades_prueba";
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
          minLength={campo.minLength}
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
  requerido,
  tipoSoporte,
}: {
  requerido: boolean;
  tipoSoporte: "documento" | "imagen" | "documento_imagen";
}) {
  const accept = tipoSoporte === "imagen"
    ? "image/jpeg,image/png"
    : tipoSoporte === "documento"
      ? "application/pdf"
      : "application/pdf,image/jpeg,image/png";

  return (
    <label className="field field-wide">
      <p>{requerido && <span className="required">*</span>} Soporte o evidencia</p>
      <input type="file" name="soporte" accept={accept} required={requerido} />
      <small>Formatos permitidos: {tipoSoporte === "imagen" ? "JPG o PNG" : tipoSoporte === "documento" ? "PDF" : "PDF, JPG o PNG"}.</small>
    </label>
  );
}
