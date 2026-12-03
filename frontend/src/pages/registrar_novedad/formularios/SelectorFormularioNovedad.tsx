import { useEffect, useMemo, useState, type FormEvent } from "react";
import { useSesion } from "../../../api/sesion";
import {
  CampoFormulario,
  CampoSoporte,
  FormularioNovedad,
  type ValoresFormulario,
} from "./componentes_comunes";
import {
  catalogoTiposNovedad,
  type CampoNovedad,
} from "./catalogo_tipos_novedades";

export default function SelectorFormularioNovedad() {
  const sesion = useSesion(["id_rol", "identi_user"]);
  const rolId = String(sesion.data?.data?.id_rol ?? "");
  const personaId = String(sesion.data?.data?.identi_user ?? "");
  const tiposRol = catalogoTiposNovedad.find((rol) => rol.id === rolId);
  const [tipoCodigo, setTipoCodigo] = useState("");
  const [categoriaCodigo, setCategoriaCodigo] = useState("");
  const [valores, setValores] = useState<ValoresFormulario>({});
  const [mensajeValidacion, setMensajeValidacion] = useState("");

  const tipoActual = tiposRol?.Tipos_novedad.find((tipo) => tipo.id === tipoCodigo);
  const requiereCategoria = Boolean(tipoActual && tipoActual.requiereCategoria !== false && tipoActual.categorias.length > 0);
  const categoriaActual = tipoActual?.categorias.find((categoria) => categoria.id === categoriaCodigo);
  const formularioActivo = Boolean(tipoActual && (!requiereCategoria || categoriaActual));
  const camposActuales = useMemo(() => [
    ...(tipoActual?.campos_independientes ?? []),
    ...(categoriaActual?.campos ?? []),
  ], [tipoActual, categoriaActual]);

  useEffect(() => {
    if (personaId) {
      setValores((actuales) => ({ ...actuales, persona_id: personaId }));
    }
  }, [personaId]);

  function limpiarFormulario() {
    setValores(personaId ? { persona_id: personaId } : {});
    setMensajeValidacion("");
  }

  function cambiarCampo(nombre: string, valor: string | string[]) {
    setMensajeValidacion("");
    setValores((actuales) => {
      const siguientes = { ...actuales, [nombre]: valor };
      const invalidados = new Set<string>([nombre]);

      // Vacía descendientes al cambiar la selección de la que dependen:
      // persona -> fichas, ficha -> aprendices y sede -> ambientes.
      let huboCambios = true;
      while (huboCambios) {
        huboCambios = false;
        camposActuales.forEach((campo) => {
          const dependeDeValorCambiado = campo.dependeDe && invalidados.has(campo.dependeDe);
          const quedaOculto = campo.visibleCuando &&
            invalidados.has(campo.visibleCuando.campo) &&
            siguientes[campo.visibleCuando.campo] !== campo.visibleCuando.valor;
          if ((dependeDeValorCambiado || quedaOculto) && !invalidados.has(campo.nombre)) {
            invalidados.add(campo.nombre);
            huboCambios = true;
          }
        });
      }

      invalidados.forEach((nombreInvalidado) => {
        if (nombreInvalidado !== nombre) {
          siguientes[nombreInvalidado] = camposActuales.find((campo) => campo.nombre === nombreInvalidado)?.tipo === "checkbox-group" ? [] : "";
        }
      });
      return siguientes;
    });
  }

  function validarFormulario(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (categoriaActual?.id === "adelanto_formacion" &&
        String(valores.fecha_nueva ?? "") >= String(valores.fecha_original ?? "")) {
      setMensajeValidacion("La nueva fecha debe ser anterior a la fecha original.");
      return;
    }
    if (categoriaActual?.id === "cambio_ambiente" &&
        valores.ambiente_original_id === valores.ambiente_nuevo_id) {
      setMensajeValidacion("El ambiente nuevo debe ser diferente del ambiente original.");
      return;
    }
    if (String(valores.fecha_fin ?? "") < String(valores.fecha_inicio ?? "")) {
      setMensajeValidacion("La fecha de fin no puede ser anterior a la fecha de inicio.");
      return;
    }
    setMensajeValidacion("El formulario de prueba cumple las validaciones del navegador y las reglas configuradas.");
  }

  if (sesion.isLoading) return <p className="muted">Cargando el perfil...</p>;
  if (!tiposRol) return <p role="alert">No hay tipos de novedad configurados para tu rol.</p>;

  return (
    <div>
      <div className="form-grid">
        <label className="field field-wide">
          <p><span className="required">*</span> Tipo de novedad</p>
          <select
            value={tipoCodigo}
            required
            onChange={(event) => {
              setTipoCodigo(event.currentTarget.value);
              setCategoriaCodigo("");
              limpiarFormulario();
            }}
          >
            <option value="">Seleccionar tipo...</option>
            {tiposRol.Tipos_novedad.map((tipo) => (
              <option key={tipo.id} value={tipo.id}>{tipo.nombre}</option>
            ))}
          </select>
        </label>

        {tipoActual && requiereCategoria && (
          <label className="field field-wide">
            <p><span className="required">*</span> Categoría o caso</p>
            <select
              value={categoriaCodigo}
              required
              onChange={(event) => {
                setCategoriaCodigo(event.currentTarget.value);
                limpiarFormulario();
              }}
            >
              <option value="">Seleccionar categoría...</option>
              {tipoActual.categorias.map((categoria) => (
                <option key={categoria.id} value={categoria.id}>{categoria.nombre}</option>
              ))}
            </select>
          </label>
        )}
      </div>

      {formularioActivo && tipoActual && (
        <>
          <div className="info-banner">
            <strong>{tipoActual.nombre}{categoriaActual ? ` · ${categoriaActual.nombre}` : ""}</strong>
            {categoriaActual && <div>{categoriaActual.descripcion}</div>}
          </div>

          <FormularioNovedad
            ariaLabel={`Formulario de novedad: ${tipoActual.nombre}${categoriaActual ? ` - ${categoriaActual.nombre}` : ""}`}
            onSubmit={validarFormulario}
          >
            {camposActuales.map((campo) => (
              <CampoFormulario
                key={campo.nombre}
                campo={campo}
                valores={valores}
                onChange={cambiarCampo}
              />
            ))}
 
            <CampoSoporte
              requerido={categoriaActual?.soporte === "obligatorio"}
              tipoSoporte={categoriaActual?.tipoSoporte ?? "documento_imagen"}
            />
            <div className="field field-wide">
              <button className="btn-primary" type="submit">Validar formulario de prueba</button>
            </div>
          </FormularioNovedad>
          {mensajeValidacion && <div className="info-banner" role="status">{mensajeValidacion}</div>}
        </>
      )}
    </div>
  );
}
