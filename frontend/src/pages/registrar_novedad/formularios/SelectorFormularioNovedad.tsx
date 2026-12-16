import { useEffect, useMemo, useState, type FormEvent } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useSesion } from "../../../api/sesion";
import {
  CampoFormulario,
  CampoSoporte,
  FormularioNovedad,
  type ValoresFormulario,
} from "./componentes_comunes";
import {
  catalogoTiposNovedad,
  selectorFichas,
  type OpcionCampo,
} from "./catalogo_tipos_novedades";
import { useRegistrarNovedad } from "../../../api/novedades";
import { useRedirigir } from "../../../funciones generales";
import { ROL_ID_APRENDIZ, ROL_ID_INSTRUCTOR } from "../../../utils/roles";

export default function SelectorFormularioNovedad() {
  const sesion = useSesion(["id_rol", "identi_user"]);
  const id_rol = String(sesion.data?.data?.id_rol ?? "");
  const identi_user = String(sesion.data?.data?.identi_user ?? "");
  const tiposRol = catalogoTiposNovedad.find((rol) => rol.id_rol === id_rol);
  const [idTipoNovedad, setIdTipoNovedad] = useState("");
  const [idCategoria, setIdCategoria] = useState("");
  const [valores, setValores] = useState<ValoresFormulario>({});
  const [archivosSoporte, setArchivosSoporte] = useState<File[]>([]);
  const [mensajeValidacion, setMensajeValidacion] = useState("");
  const { mutate, isPending } = useRegistrarNovedad();
  const queryClient = useQueryClient();
  const redirigir = useRedirigir();

  const tipoActual = tiposRol?.Tipos_novedad.find(
    (tipo) => tipo.id_tipo_novedad === idTipoNovedad,
  );
  const requiereCategoria = Boolean(tipoActual && tipoActual.requiereCategoria !== false && tipoActual.categorias.length > 0);
  const categoriaActual = tipoActual?.categorias.find(
    (categoria) => categoria.id_categoria === idCategoria,
  );
  const formularioActivo = Boolean(tipoActual && (!requiereCategoria || categoriaActual));
  const camposActuales = useMemo(() => {
    const camposBase = [
      ...(tipoActual?.campos_independientes ?? []),
      ...(categoriaActual?.campos ?? []),
    ];
    const campos = camposBase.map((campo) =>
      tipoActual?.nombre.trim().toLocaleLowerCase() === "otro" && campo.nombre === "descripcion"
        ? { ...campo, minLength: 20 }
        : campo,
    );
    const tieneSelectorFicha = campos.some(
      (campo) => campo.fuenteOpciones === "fichas",
    );

    if (id_rol === ROL_ID_INSTRUCTOR && !tieneSelectorFicha) {
      campos.unshift(selectorFichas());
    }
    return campos;
  }, [tipoActual, categoriaActual, id_rol]);

  useEffect(() => {
    if (identi_user) {
      setValores((actuales) => ({ ...actuales, identi_user }));
    }
  }, [identi_user]);

  function limpiarFormulario() {
    setValores(identi_user ? { identi_user } : {});
    setArchivosSoporte([]);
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

  async function validarFormulario(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (archivosSoporte.length === 0) {
      setMensajeValidacion("Adjunta al menos un soporte para registrar la novedad.");
      return;
    }
    const textoOtro = tipoActual?.nombre.trim().toLocaleLowerCase() === "otro"
      ? "descripcion"
      : valores.motivo_inasistencia === "otro"
        ? "detalle_motivo"
        : valores.tipo_permiso === "otro"
          ? "otro_permiso"
          : "";
    const valorOtro = textoOtro ? valores[textoOtro] : undefined;
    if (textoOtro && (typeof valorOtro !== "string" || valorOtro.trim().length < 20)) {
      setMensajeValidacion("Cuando eliges Otro, explica el detalle con al menos 20 caracteres.");
      return;
    }
    const formulario = event.currentTarget;
    const formularioDatos = new FormData(formulario);
    const datosNovedad: Record<string, unknown> = { ...valores };
    delete datosNovedad.identi_user;
    let errorOpciones = "";
    camposActuales.forEach((campo) => {
      const valorSeleccionado = datosNovedad[campo.nombre];
      const opciones = campo.opciones ?? (campo.fuenteOpciones
        ? queryClient.getQueryData<OpcionCampo[]>([
            "opciones-novedad-prueba",
            campo.fuenteOpciones,
            campo.dependeDe && typeof valores[campo.dependeDe] === "string"
              ? valores[campo.dependeDe]
              : undefined,
          ])
        : undefined);
      if (!opciones) return;

      if (Array.isArray(valorSeleccionado)) {
        const seleccionadas = valorSeleccionado.map((id) =>
          opciones.find((opcion) => opcion.id === id),
        );
        if (seleccionadas.some((opcion) => !opcion)) {
          errorOpciones = `No se pudieron recuperar los nombres de las opciones seleccionadas en "${campo.etiqueta}". Vuelve a seleccionarlas.`;
          return;
        }
        datosNovedad[campo.nombre] = seleccionadas.map((opcion) => ({
          id: opcion!.id,
          nombre: opcion!.nombre,
        }));
        return;
      }

      if (typeof valorSeleccionado !== "string" || !valorSeleccionado) return;
      const opcionSeleccionada = opciones.find(
        (opcion) => opcion.id === valorSeleccionado,
      );
      if (!opcionSeleccionada) {
        errorOpciones = `No se pudo recuperar el nombre de la opción seleccionada en "${campo.etiqueta}". Vuelve a seleccionarla.`;
        return;
      }
      datosNovedad[campo.nombre] = {
        id: opcionSeleccionada.id,
        nombre: opcionSeleccionada.nombre,
      };
    });
    if (errorOpciones) {
      setMensajeValidacion(errorOpciones);
      return;
    }
    formularioDatos.set("id_tipo_novedad", tipoActual?.id_tipo_novedad ?? "");
    formularioDatos.set("id_categoria", categoriaActual?.id_categoria ?? "");
    formularioDatos.set("datos", JSON.stringify(datosNovedad));
    archivosSoporte.forEach((archivo) => {
      formularioDatos.append("soporte", archivo, archivo.name);
    });

    setMensajeValidacion("");
    mutate(formularioDatos, {
      onSuccess: (resultado) => {
        formulario.reset();
        setValores(identi_user ? { identi_user } : {});
        setArchivosSoporte([]);
        setIdTipoNovedad("");
        setIdCategoria("");
        redirigir(resultado);
      },
      onError: (error) => {
        setMensajeValidacion(
          error instanceof Error ? error.message : "No se pudo registrar la novedad.",
        );
      },
    })
  }

  if (sesion.isLoading) return <p className="muted">Cargando el novedades...</p>;
  if (!tiposRol) return <p role="alert">No hay tipos de novedad configurados para tu rol.</p>;

  return (
    <div>
      <div className="form-grid">
        <label className="field field-wide">
          <p><span className="required">*</span> Tipo de novedad</p>
          <select
            value={idTipoNovedad}
            required
            onChange={(event) => {
              setIdTipoNovedad(event.currentTarget.value);
              setIdCategoria("");
              limpiarFormulario();
            }}
          >
            <option value="">Seleccionar tipo...</option>
            {tiposRol.Tipos_novedad.map((tipo) => (
              <option key={tipo.id_tipo_novedad} value={tipo.id_tipo_novedad}>{tipo.nombre}</option>
            ))}
          </select>
        </label>

        {tipoActual && requiereCategoria && (
          <label className="field field-wide">
            <p><span className="required">*</span> Categoría o caso</p>
            <select
              value={idCategoria}
              required
              onChange={(event) => {
                setIdCategoria(event.currentTarget.value);
                limpiarFormulario();
              }}
            >
              <option value="">Seleccionar categoría...</option>
              {tipoActual.categorias.map((categoria) => (
                <option key={categoria.id_categoria} value={categoria.id_categoria}>{categoria.nombre}</option>
              ))}
            </select>
          </label>
        )}
      </div>

      {id_rol === ROL_ID_APRENDIZ && (
        <div className="info-banner" role="status">
          Al registrar, la novedad se compartirá con todos los instructores
          asociados a tu ficha.
        </div>
      )}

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
              key={`${idTipoNovedad}:${idCategoria}`}
              archivos={archivosSoporte}
              onChangeArchivos={(archivos) => {
                setArchivosSoporte(archivos);
                setMensajeValidacion("");
              }}
            />
            <div className="field field-wide">
              <button className="btn-primary" type="submit" disabled={isPending}>
                {isPending ? "Registrando..." : "Registrar novedad"}
              </button>
            </div>
          </FormularioNovedad>
          {mensajeValidacion && <div className="info-banner" role="status">{mensajeValidacion}</div>}
        </>
      )}
    </div>
  );
}
