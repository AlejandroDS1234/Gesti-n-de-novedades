export type OpcionCampo = { id: string; nombre: string };

/** Reglas compartidas por el hook de consulta y el control que muestra las opciones. */
export const fuentesOpciones = {
  sedes: { requierePadre: false, nombrePadre: undefined },
  ambientes: { requierePadre: true, nombrePadre: "la sede" },
  fichas: { requierePadre: true, nombrePadre: "la persona" },
  personas_relacionadas: { requierePadre: true, nombrePadre: "la persona" },
  aprendices: { requierePadre: true, nombrePadre: "la ficha" },
  competencias: { requierePadre: false, nombrePadre: undefined },
} as const;

export type FuenteOpciones = keyof typeof fuentesOpciones;

export type CampoNovedad = {
  nombre: string;
  etiqueta: string;
  tipo:
    | "text"
    | "date"
    | "time"
    | "email"
    | "url"
    | "number"
    | "textarea"
    | "select"
    | "checkbox-group";
  requerido?: boolean;
  opciones?: OpcionCampo[];
  fuenteOpciones?: FuenteOpciones;
  dependeDe?: string;
  permitirTodas?: boolean;
  ancho?: boolean;
  placeholder?: string;
  min?: number;
  max?: number;
  minLength?: number;
  maxLength?: number;
  visibleCuando?: { campo: string; valor: string };
};

export type CategoriaTipoNovedad = {
  id: string;
  nombre: string;
  descripcion: string;
  categorias: CategoriaNovedad[];
  campos_independientes: CampoNovedad[];
  requiereCategoria?: boolean;
};

export type CategoriaNovedad = {
  id: string;
  nombre: string;
  descripcion: string;
  campos: CampoNovedad[];
  soporte?: "opcional" | "obligatorio";
  tipoSoporte?: "documento" | "imagen" | "documento_imagen";
};

export type TiposPorRol = {
  id: string;
  nombre: string;
  Tipos_novedad: CategoriaTipoNovedad[];
};

const campo = (
  nombre: string,
  etiqueta: string,
  tipo: CampoNovedad["tipo"],
  extras: Omit<CampoNovedad, "nombre" | "etiqueta" | "tipo"> = {},
): CampoNovedad => ({ nombre, etiqueta, tipo, ...extras });

const opciones = (...nombres: string[]) =>
  nombres.map((nombre, index) => ({ id: String(index + 1), nombre }));

const categoria = (
  id: string,
  nombre: string,
  descripcion: string,
  campos: CampoNovedad[] = [],
  soporte?: CategoriaNovedad["soporte"],
  tipoSoporte?: CategoriaNovedad["tipoSoporte"],
): CategoriaNovedad => ({
  id,
  nombre,
  descripcion,
  campos,
  ...(soporte ? { soporte } : {}),
  ...(tipoSoporte ? { tipoSoporte } : {}),
});

const selectorFichas = (multiple = false): CampoNovedad =>
  campo(
    multiple ? "ficha_ids" : "ficha_id",
    multiple ? "Fichas afectadas" : "Ficha",
    multiple ? "checkbox-group" : "select",
    {
      requerido: true,
      fuenteOpciones: "fichas",
      dependeDe: "persona_id",
      permitirTodas: multiple,
      ancho: multiple,
    },
  );

const selectorAmbiente = (
  nombre = "ambiente_id",
  etiqueta = "Ambiente",
): CampoNovedad =>
  campo(nombre, etiqueta, "select", {
    requerido: true,
    fuenteOpciones: "ambientes",
    dependeDe: "sede_id",
  });

function tipoPersonal(): CategoriaTipoNovedad {
  return {
    id: "personal",
    nombre: "Personal",
    descripcion:
      "Situaciones personales que afectan la asistencia a la formación.",
    campos_independientes: [],
    categorias: [
      categoria(
        "inasistencia",
        "Inasistencia",
        "Reporte de una inasistencia.",
        [
          campo("motivo_inasistencia", "Motivo de la inasistencia", "select", {
            requerido: true,
            opciones: opciones(
              "Cruce de actividades académicas",
              "Actividad institucional",
              "Situación personal",
              "Otro",
            ),
          }),
          campo("detalle_motivo", "Detalle del motivo", "textarea", {
            requerido: true,
            ancho: true,
            maxLength: 1000,
          }),
          campo("fecha_inicio", "Fecha de inicio", "date", {
            requerido: true,
          }),
          campo("hora_inicio", "Hora de inicio", "time", {
            requerido: true,
          }),
          campo("fecha_fin", "Fecha de fin", "date", {
            requerido: true,
          }),
          campo("hora_fin", "Hora de fin", "time", {
            requerido: true,
          }),
        ],
      ),
      categoria(
        "llegada_tarde_salida_anticipada",
        "Llegada tarde o salida anticipada",
        "Reporte de llegada tarde o salida anticipada.",
        [
          campo("tipo_situacion", "Tipo de situación", "select", {
            requerido: true,
            opciones: opciones("Llegada tarde", "Salida anticipada"),
          }),
          campo("fecha_evento", "Fecha en que ocurrió", "date", {
            requerido: true,
          }),
          campo("motivo", "Motivo", "textarea", {
            requerido: true,
            ancho: true,
          }),
          campo("hora_prevista", "Hora prevista", "time", { requerido: true }),
          campo("hora_real", "Hora real", "time", { requerido: true }),
        ],
      ),
    ],
  };
}

function tipoAmbiente(): CategoriaTipoNovedad {
  return {
    id: "ambiente",
    nombre: "Ambiente",
    descripcion:
      "Reporte de daños o situaciones relacionadas con un ambiente de formación.",
    campos_independientes: [
      campo("sede_id", "Sede", "select", {
        requerido: true,
        fuenteOpciones: "sedes",
      }),
      selectorAmbiente(),
      campo("fecha_inicio", "Fecha de inicio", "date", {
        requerido: true,
      }),
      campo("hora_inicio", "Hora de inicio", "time", {
        requerido: true,
      }),
      campo("fecha_fin", "Fecha de fin", "date", { requerido: true }),
      campo("hora_fin", "Hora de fin", "time", { requerido: true }),
      campo("descripcion", "Descripción", "textarea", {
        requerido: true,
        ancho: true,
        minLength: 10,
        maxLength: 1000,
      }),
    ],
    categorias: [
      categoria(
        "acceso_llaves",
        "Acceso / llaves",
        "Problemas de acceso o disponibilidad de llaves.",
        [],
        "obligatorio",
        "imagen",
      ),
      categoria(
        "climatizacion",
        "Climatización",
        "Problemas con aire acondicionado o ventilación.",
        [],
        "obligatorio",
        "imagen",
      ),
      categoria(
        "mobiliario_tablero",
        "Mobiliario / tablero",
        "Daños o faltantes de mobiliario o tablero.",
        [],
        "obligatorio",
        "imagen",
      ),
      categoria(
        "equipos_computo",
        "Equipos de cómputo",
        "Problemas con equipos de cómputo.",
        [],
        "obligatorio",
        "imagen",
      ),
      categoria(
        "electrico",
        "Eléctrico",
        "Problemas eléctricos en el ambiente.",
        [],
        "obligatorio",
        "imagen",
      ),
      categoria(
        "aseo",
        "Aseo",
        "Necesidades de aseo en el ambiente.",
        [],
        "obligatorio",
        "imagen",
      ),
      categoria(
        "otro",
        "Otro",
        "Otra situación del ambiente.",
        [],
        "obligatorio",
        "imagen",
      ),
    ],
  };
}

const tiposPersonalesYAmbiente = [tipoPersonal(), tipoAmbiente()];

/** Campos comunes al registro; se dibujan fuera de tipos y categorías. */
export const camposComunesRegistro: CampoNovedad[] = [
  campo("fecha_inicio", "Fecha de inicio", "date", {
    requerido: true,
  }),
  campo("hora_inicio", "Hora de inicio", "time", { requerido: true }),
  campo("fecha_fin", "Fecha de fin", "date", { requerido: true }),
  campo("hora_fin", "Hora de fin", "time", { requerido: true }),
  campo("descripcion", "Descripción", "textarea", {
    requerido: true,
    ancho: true,
    minLength: 10,
    maxLength: 1000,
  }),
];

export const catalogoTiposNovedad: TiposPorRol[] = [
  {
    id: "1",
    nombre: "Aprendiz",
    Tipos_novedad: [
      ...tiposPersonalesYAmbiente,
      {
        id: "otro",
        nombre: "Otro",
        descripcion:
          "Novedad que no corresponde a ninguno de los tipos anteriores.",
        requiereCategoria: false,
        campos_independientes: camposComunesRegistro,
        categorias: [],
      },
    ],
  },
  {
    id: "2",
    nombre: "Instructor",
    Tipos_novedad: [
      ...tiposPersonalesYAmbiente,
      {
        id: "programacion_formacion",
        nombre: "Programación de la formación",
        descripcion:
          "Cambios relacionados con horarios, ambientes, sesiones y actividades de formación.",
        campos_independientes: [],
        categorias: [
          categoria(
            "cambio_ambiente",
            "Cambio de ambiente",
            "Cambio de ambiente asignado a una ficha.",
            [
              selectorFichas(),
              campo("fecha_cambio", "Fecha del cambio", "date", {
                requerido: true,
              }),
              campo("sede_id", "Sede", "select", {
                requerido: true,
                fuenteOpciones: "sedes",
              }),
              selectorAmbiente("ambiente_original_id", "Ambiente original"),
              selectorAmbiente("ambiente_nuevo_id", "Ambiente nuevo"),
              campo("motivo", "Motivo", "textarea", {
                requerido: true,
                ancho: true,
              }),
            ],
          ),
          categoria(
            "cambio_horario",
            "Cambio de horario",
            "Modificación del horario de una ficha.",
            [
              selectorFichas(),
              campo("fecha_cambio", "Fecha del cambio", "date", {
                requerido: true,
              }),
              campo("hora_inicio_original", "Hora de inicio original", "time", {
                requerido: true,
              }),
              campo("hora_fin_original", "Hora de fin original", "time", {
                requerido: true,
              }),
              campo("hora_inicio_nueva", "Nueva hora de inicio", "time", {
                requerido: true,
              }),
              campo("hora_fin_nueva", "Nueva hora de fin", "time", {
                requerido: true,
              }),
              campo("motivo", "Motivo", "textarea", {
                requerido: true,
                ancho: true,
              }),
            ],
          ),
          categoria(
            "adelanto_formacion",
            "Adelanto de formación",
            "Adelanto de una jornada de formación.",
            [
              selectorFichas(),
              campo("fecha_original", "Fecha original", "date", {
                requerido: true,
              }),
              campo("fecha_nueva", "Nueva fecha", "date", { requerido: true }),
              campo("hora_inicio", "Hora de inicio", "time", {
                requerido: true,
              }),
              campo("hora_fin", "Hora de fin", "time", { requerido: true }),
              campo("sede_id", "Sede", "select", {
                requerido: true,
                fuenteOpciones: "sedes",
              }),
              selectorAmbiente(),
              campo("motivo", "Motivo", "textarea", {
                requerido: true,
                ancho: true,
              }),
            ],
          ),
          categoria(
            "reprogramacion_sesion",
            "Reprogramación o reposición de sesión",
            "Registro de una sesión que se repone.",
            [
              selectorFichas(),
              campo("sesion_repuesta", "Sesión que se repone", "text", {
                requerido: true,
              }),
              campo("fecha_nueva", "Nueva fecha", "date", { requerido: true }),
              campo("hora_inicio", "Hora de inicio", "time", {
                requerido: true,
              }),
              campo("hora_fin", "Hora de fin", "time", { requerido: true }),
              campo("sede_id", "Sede", "select", {
                requerido: true,
                fuenteOpciones: "sedes",
              }),
              selectorAmbiente(),
              campo("motivo", "Motivo", "textarea", {
                requerido: true,
                ancho: true,
              }),
            ],
          ),
          categoria(
            "cancelacion_sesion",
            "Cancelación de sesión",
            "Cancelación de una sesión de formación.",
            [
              selectorFichas(),
              campo("fecha_sesion", "Fecha de la sesión", "date", {
                requerido: true,
              }),
              campo("motivo_cancelacion", "Motivo de cancelación", "textarea", {
                requerido: true,
                ancho: true,
              }),
              campo("habra_reposicion", "¿Habrá reposición?", "select", {
                requerido: true,
                opciones: opciones("Sí", "No"),
              }),
            ],
          ),
          categoria(
            "cambio_modalidad",
            "Cambio de modalidad",
            "Cambio entre modalidad presencial y virtual.",
            [
              selectorFichas(),
              campo("fecha_cambio", "Fecha del cambio", "date", {
                requerido: true,
              }),
              campo("modalidad_nueva", "Nueva modalidad", "select", {
                requerido: true,
                opciones: opciones("Presencial", "Virtual"),
              }),
              campo("plataforma", "Plataforma", "text", {
                requerido: true,
                visibleCuando: { campo: "modalidad_nueva", valor: "2" },
              }),
              campo("enlace_conexion", "Enlace de conexión", "url", {
                requerido: true,
                visibleCuando: { campo: "modalidad_nueva", valor: "2" },
              }),
              campo("motivo", "Motivo", "textarea", {
                requerido: true,
                ancho: true,
              }),
            ],
          ),
          categoria(
            "formacion_fuera_centro",
            "Formación fuera del centro",
            "Actividad de formación realizada fuera del centro.",
            [
              selectorFichas(),
              campo("fecha_actividad", "Fecha de la actividad", "date", {
                requerido: true,
              }),
              campo("lugar", "Lugar de la actividad", "text", {
                requerido: true,
              }),
              campo("hora_inicio", "Hora de inicio", "time", {
                requerido: true,
              }),
              campo("hora_fin", "Hora de finalización", "time", {
                requerido: true,
              }),
              campo("motivo", "Motivo", "textarea", {
                requerido: true,
                ancho: true,
              }),
            ],
          ),
        ],
      },
      {
        id: "ausencia_instructor",
        nombre: "Ausencia o disponibilidad del instructor",
        descripcion:
          "Inasistencias, permisos, incapacidades y disponibilidad del instructor.",
        campos_independientes: [],
        categorias: [
          categoria(
            "inasistencia",
            "Inasistencia",
            "Inasistencia que afecta una o más fichas.",
            [
              selectorFichas(true),
              campo("motivo", "Motivo", "textarea", {
                requerido: true,
                ancho: true,
              }),
            ],
          ),
          categoria(
            "llegada_tarde_salida_anticipada",
            "Llegada tarde o salida anticipada",
            "Llegada tarde o salida anticipada del instructor.",
            [
              selectorFichas(),
              campo("tipo_situacion", "Tipo de situación", "select", {
                requerido: true,
                opciones: opciones("Llegada tarde", "Salida anticipada"),
              }),
              campo("fecha_evento", "Fecha en que ocurrió", "date", {
                requerido: true,
              }),
              campo("hora_prevista", "Hora prevista", "time", {
                requerido: true,
              }),
              campo("hora_real", "Hora real", "time", { requerido: true }),
              campo("motivo", "Motivo", "textarea", {
                requerido: true,
                ancho: true,
              }),
            ],
          ),
          categoria(
            "atencion_parcial",
            "Atención parcial de la jornada",
            "Rango durante el que el instructor podrá atender la formación.",
            [
              selectorFichas(),
              campo("fecha_evento", "Fecha en que ocurrió", "date", {
                requerido: true,
              }),
              campo(
                "hora_inicio_atencion",
                "Hora de inicio de atención",
                "time",
                { requerido: true },
              ),
              campo(
                "hora_fin_atencion",
                "Hora de finalización de atención",
                "time",
                { requerido: true },
              ),
              campo("motivo", "Motivo", "textarea", {
                requerido: true,
                ancho: true,
              }),
            ],
          ),
          categoria(
            "incapacidad_medica",
            "Incapacidad médica",
            "Incapacidad médica del instructor.",
            [
              selectorFichas(true),
              campo("dias", "Cantidad de días", "number", {
                requerido: true,
                min: 1,
              }),
              campo("fecha_inicio", "Fecha de inicio", "date", {
                requerido: true,
              }),
              campo("fecha_fin", "Fecha de fin", "date", {
                requerido: true,
              }),
              campo("descripcion", "Descripción", "textarea", {
                requerido: true,
                ancho: true,
              }),
            ],
            "obligatorio",
            "documento",
          ),
          categoria(
            "permiso_licencia",
            "Permiso o licencia",
            "Solicitud de permiso o licencia.",
            [
              selectorFichas(true),
              campo("tipo_permiso", "Tipo de permiso", "select", {
                requerido: true,
                opciones: opciones("Personal", "Familiar", "Académico", "Otro"),
              }),
              campo("otro_permiso", "Otro permiso", "text", {
                requerido: true,
                visibleCuando: { campo: "tipo_permiso", valor: "4" },
              }),
              campo("fecha_inicio", "Fecha de inicio", "date", {
                requerido: true,
              }),
              campo("hora_inicio", "Hora de inicio", "time", {
                requerido: true,
              }),
              campo("fecha_fin", "Fecha de fin", "date", {
                requerido: true,
              }),
              campo("hora_fin", "Hora de fin", "time", {
                requerido: true,
              }),
              campo("motivo_detalle", "Motivo o detalle", "textarea", {
                requerido: true,
                ancho: true,
              }),
            ],
            "obligatorio",
            "documento",
          ),
          categoria(
            "comision_capacitacion",
            "Comisión o capacitación institucional",
            "Participación en una comisión o capacitación institucional.",
            [
              selectorFichas(true),
              campo(
                "evento_actividad",
                "Nombre del evento o actividad",
                "text",
                { requerido: true },
              ),
              campo("lugar", "Lugar de la actividad", "text"),
              campo("fecha_evento", "Fecha en que ocurrió", "date", {
                requerido: true,
              }),
              campo("hora_inicio", "Hora de inicio", "time", {
                requerido: true,
              }),
              campo("hora_fin", "Hora de fin", "time", {
                requerido: true,
              }),
              campo("descripcion", "Descripción", "textarea", {
                requerido: true,
                ancho: true,
              }),
            ],
            "obligatorio",
            "documento",
          ),
          categoria(
            "calamidad_fuerza_mayor",
            "Calamidad doméstica o fuerza mayor",
            "Situación extraordinaria que afecta la disponibilidad.",
            [
              selectorFichas(true),
              campo("tipo_situacion", "Tipo de situación", "select", {
                requerido: true,
                opciones: opciones(
                  "Calamidad doméstica",
                  "Desastre natural",
                  "Paro o bloqueo",
                  "Emergencia",
                  "Otra situación de fuerza mayor",
                ),
              }),
              campo("otra_situacion", "Otra situación", "text", {
                requerido: true,
                visibleCuando: { campo: "tipo_situacion", valor: "5" },
              }),
              campo(
                "descripcion_situacion",
                "Descripción de la situación",
                "textarea",
                { requerido: true, ancho: true },
              ),
              campo("fecha_evento", "Fecha en que ocurrió", "date", {
                requerido: true,
              }),
              campo("hora_inicio", "Hora de inicio", "time", {
                requerido: true,
              }),
              campo("hora_fin", "Hora de fin", "time", {
                requerido: true,
              }),
            ],
            "obligatorio",
            "documento",
          ),
        ],
      },
      {
        id: "reemplazos",
        nombre: "Reemplazos",
        descripcion:
          "Solicitudes, acuerdos e intercambios de sesiones entre instructores.",
        campos_independientes: [],
        categorias: [
          categoria(
            "solicitud_reemplazo",
            "Solicitud de reemplazo",
            "Solicitud para que otro instructor realice el reemplazo.",
            [
              selectorFichas(),
              campo("fecha_reemplazo", "Fecha del reemplazo", "date", {
                requerido: true,
              }),
              campo("hora_inicio", "Hora de inicio", "time", {
                requerido: true,
              }),
              campo("hora_fin", "Hora de finalización", "time", {
                requerido: true,
              }),
              campo(
                "competencia_id",
                "Competencia o resultado de aprendizaje",
                "select",
                {
                  requerido: true,
                  ancho: true,
                  fuenteOpciones: "competencias",
                },
              ),
              campo("motivo", "Motivo", "textarea", {
                ancho: true,
                requerido: true,
              }),
            ],
          ),
          categoria(
            "reemplazo_acordado",
            "Reemplazo acordado con otro instructor",
            "Registro de un reemplazo previamente acordado.",
            [
              selectorFichas(),
              campo("fecha_reemplazo", "Fecha del reemplazo", "date", {
                requerido: true,
              }),
              campo("hora_inicio", "Hora de inicio", "time", {
                requerido: true,
              }),
              campo("hora_fin", "Hora de finalización", "time", {
                requerido: true,
              }),
              campo(
                "instructor_reemplazante_id",
                "Instructor reemplazante",
                "select",
                {
                  requerido: true,
                  fuenteOpciones: "personas_relacionadas",
                  dependeDe: "persona_id",
                },
              ),
              campo(
                "motivo_observaciones",
                "Motivo y observaciones",
                "textarea",
                { ancho: true, requerido: true },
              ),
            ],
          ),
          categoria(
            "intercambio_sesiones",
            "Intercambio de sesiones entre instructores",
            "Intercambio de dos sesiones entre instructores.",
            [
              campo("ficha_propia_id", "Ficha propia", "select", {
                requerido: true,
                fuenteOpciones: "fichas",
                dependeDe: "persona_id",
              }),
              campo("fecha_sesion_propia", "Fecha de mi sesión", "date", {
                requerido: true,
              }),
              campo(
                "hora_inicio_propia",
                "Hora de inicio de mi sesión",
                "time",
                { requerido: true },
              ),
              campo(
                "hora_fin_propia",
                "Hora de finalización de mi sesión",
                "time",
                { requerido: true },
              ),
              campo(
                "instructor_intercambio_id",
                "Instructor con quien intercambio",
                "select",
                {
                  requerido: true,
                  fuenteOpciones: "personas_relacionadas",
                  dependeDe: "persona_id",
                },
              ),
              campo("ficha_otro_id", "Ficha del otro instructor", "select", {
                requerido: true,
                fuenteOpciones: "fichas",
                dependeDe: "instructor_intercambio_id",
              }),
              campo(
                "fecha_sesion_intercambiada",
                "Fecha de la sesión intercambiada",
                "date",
                { requerido: true },
              ),
              campo(
                "hora_inicio_intercambiada",
                "Hora de inicio de la sesión intercambiada",
                "time",
                { requerido: true },
              ),
              campo(
                "hora_fin_intercambiada",
                "Hora de finalización de la sesión intercambiada",
                "time",
                { requerido: true },
              ),
              campo(
                "motivo_observaciones",
                "Motivo y observaciones",
                "textarea",
                {
                  ancho: true,
                  requerido: true,
                },
              ),
            ],
          ),
        ],
      },
      {
        id: "situaciones_grupo",
        nombre: "Situaciones con el grupo",
        descripcion:
          "Inasistencias grupales, convivencia, accidentes y emergencias.",
        campos_independientes: [],
        categorias: [
          categoria(
            "inasistencia_masiva",
            "Inasistencia masiva o grupal de aprendices",
            "Reporte de inasistencia de varios aprendices.",
            [
              selectorFichas(),
              campo("fecha_evento", "Fecha", "date", { requerido: true }),
              campo(
                "cantidad_aprendices",
                "Cantidad de aprendices ausentes",
                "number",
                { requerido: true, min: 1 },
              ),
              campo("motivo", "Posible motivo", "textarea", { ancho: true }),
            ],
          ),
          categoria(
            "situacion_disciplinaria",
            "Situación disciplinaria o de convivencia",
            "Situación que involucra a aprendices de una ficha.",
            [
              selectorFichas(),
              campo("fecha_evento", "Fecha", "date", { requerido: true }),
              campo("hora_evento", "Hora en que ocurrió", "time", { requerido: true }),
              campo(
                "aprendiz_ids",
                "Aprendices involucrados",
                "checkbox-group",
                {
                  requerido: true,
                  fuenteOpciones: "aprendices",
                  dependeDe: "ficha_id",
                  ancho: true,
                  permitirTodas: true,
                },
              ),
              campo(
                "descripcion_situacion",
                "Descripción de la situación",
                "textarea",
                { requerido: true, ancho: true },
              ),
            ],
          ),
          categoria(
            "accidente_emergencia",
            "Accidente o emergencia en formación",
            "Accidente o emergencia ocurrida durante la formación.",
            [
              selectorFichas(),
              campo("sede_id", "Sede", "select", {
                requerido: true,
                fuenteOpciones: "sedes",
              }),
              selectorAmbiente(),
              campo("fecha_evento", "Fecha", "date", { requerido: true }),
              campo("hora_evento", "Hora en que ocurrió", "time", { requerido: true }),
              campo(
                "aprendiz_ids",
                "Aprendices involucrados",
                "checkbox-group",
                {
                  requerido: true,
                  fuenteOpciones: "aprendices",
                  dependeDe: "ficha_id",
                  ancho: true,
                },
              ),
              campo(
                "descripcion_ocurrido",
                "Descripción de lo ocurrido",
                "textarea",
                { requerido: true, ancho: true },
              ),
            ],
          ),
        ],
      },
      {
        id: "recursos_formacion",
        nombre: "Recursos para la formación",
        descripcion:
          "Faltantes o fallas en recursos, plataformas y conectividad.",
        campos_independientes: [],
        categorias: [
          categoria(
            "falta_materiales",
            "Falta de materiales o insumos",
            "Reporte de recursos necesarios que no están disponibles.",
            [
              selectorFichas(),
              campo("recurso_faltante", "Recurso faltante", "text", {
                requerido: true,
              }),
              campo("cantidad_requerida", "Cantidad requerida", "number", {
                min: 1,
              }),
              campo("fecha_evento", "Fecha", "date", { requerido: true }),
              campo(
                "descripcion_necesidad",
                "Descripción o necesidad",
                "textarea",
                { requerido: true, ancho: true },
              ),
            ],
          ),
          categoria(
            "falla_plataforma",
            "Falla de plataforma o conectividad",
            "Falla que afecta plataformas o conectividad.",
            [
              selectorFichas(),
              campo("plataforma_afectada", "Plataforma afectada", "text", {
                requerido: true,
              }),
              campo("fecha_evento", "Fecha", "date", { requerido: true }),
              campo("hora_evento", "Hora en que ocurrió", "time", { requerido: true }),
              campo(
                "descripcion_falla",
                "Descripción de la falla",
                "textarea",
                { requerido: true, ancho: true },
              ),
            ],
          ),
        ],
      },
      {
        id: "otro",
        nombre: "Otro",
        descripcion:
          "Novedad que no corresponde a ninguno de los tipos anteriores.",
        requiereCategoria: false,
        campos_independientes: camposComunesRegistro,
        categorias: [],
      },
    ],
  },
];
