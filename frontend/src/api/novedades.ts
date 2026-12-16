import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import type {
  FuenteOpciones,
  OpcionCampo,
} from "../pages/registrar_novedad/formularios/catalogo_tipos_novedades";
import { fuentesOpciones } from "../pages/registrar_novedad/formularios/catalogo_tipos_novedades";

type RespuestaOpciones = {
  success: boolean;
  data?: OpcionCampo[];
  message?: string;
};

export type DatoNovedad =
  | string
  | string[]
  | { id: string; nombre: string }
  | { id: string; nombre: string }[];

export type SoporteNovedad = {
  nombre_original?: string;
  nombre_guardado?: string;
  tipo_mime?: string;
  tamano_bytes?: number;
};

export type RespuestaNovedad = {
  id_respuesta: string;
  identi_user?: string;
  nombre_user?: string;
  id_rol?: number;
  mensaje?: string;
  fecha?: string;
  leida_por_autor?: boolean;
  fecha_lectura?: string | null;
  soportes?: SoporteNovedad[];
};

export type NovedadUsuario = {
  _id: string;
  id_tipo_novedad?: number | string;
  id_categoria?: number | string;
  fecha_registro: string;
  tipo_nombre: string;
  categoria_nombre?: string;
  datos: Record<string, DatoNovedad>;
  soportes?: SoporteNovedad[];
  respuestas?: RespuestaNovedad[];
  autor?: { nombre_user?: string; id_rol?: number };
  estado?: string | number;
};

export type NovedadRecibida = NovedadUsuario & {
  destinatarios?: {
    identi_user?: string;
    leido?: boolean;
    fecha_lectura?: string | null;
  }[];
};

export type LecturaDestinatario = {
  nombre_user: string;
  leido: boolean;
  fecha_lectura: string | null;
};

type RespuestaNovedades = {
  success: boolean;
  data?: NovedadUsuario[];
  message?: string;
};

type RespuestaAccionNovedad = {
  success: boolean;
  message?: string;
};

type RespuestaDetalleNovedad = {
  success: boolean;
  data?: NovedadRecibida;
  message?: string;
};

type RespuestaLecturasNovedad = {
  success: boolean;
  data?: LecturaDestinatario[];
  message?: string;
};

type RespuestaContadorNovedades = {
  success: boolean;
  data?: { cantidad: number };
  message?: string;
};

export type ResumenInicio = {
  totales: {
    registradas?: number;
    respondidas?: number;
    recibidas?: number;
  };
  contexto_ultimas: "propia" | "recibida" | null;
  ultimas: NovedadRecibida[];
};

// -----------------------------------------------------------

async function consultarOpciones(
  fuente: FuenteOpciones,
  padreId?: string,
): Promise<OpcionCampo[]> {
  const query = padreId ? `?padre_id=${encodeURIComponent(padreId)}` : "";
  const response = await fetch(`/api/prueba/opciones/${fuente}${query}`);
  const body = (await response.json()) as RespuestaOpciones;

  if (!response.ok || !body.success || !body.data) {
    throw new Error(body.message ?? "No se pudieron cargar las opciones.");
  }
  return body.data.map((opcion) => ({
    id: String(opcion.id),
    nombre: String(opcion.nombre),
  }));
}

/** Consulta catálogos de prueba y solo ejecuta consultas dependientes con padre seleccionado. */
export function useOpcionesNovedad(
  fuente: FuenteOpciones | undefined,
  padreId?: string,
) {
  const configuracion = fuente ? fuentesOpciones[fuente] : undefined;

  return useQuery({
    queryKey: ["opciones-novedad-prueba", fuente, padreId],
    queryFn: () => {
      if (!fuente) throw new Error("No se indicó la fuente de opciones.");
      return consultarOpciones(fuente, padreId);
    },
    enabled:
      Boolean(fuente) && (!configuracion?.requierePadre || Boolean(padreId)),
    staleTime: 60_000,
  });
}

// -----------------------------------------------------------

async function enviarNovedad(datos: FormData) {
  const respuesta = await fetch("/api/registrar_novedad", {
    method: "POST",
    body: datos,
  });
  const resultado = await respuesta.json();
  if (!respuesta.ok || !resultado.success) {
    throw new Error(resultado.message ?? "No se pudo registrar la novedad.");
  }
  return resultado;
}

export function useRegistrarNovedad() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (datos: FormData) => enviarNovedad(datos),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["resumen-inicio"] });
    },
  });
}

async function consultarNovedadesUsuario(): Promise<NovedadUsuario[]> {
  const respuesta = await fetch("/api/mis_novedades");
  const resultado = (await respuesta.json()) as RespuestaNovedades;
  if (!respuesta.ok || !resultado.success || !resultado.data) {
    throw new Error(resultado.message ?? "No se pudieron consultar tus novedades.");
  }
  return resultado.data;
}

async function consultarNovedadUsuario(idNovedad: string): Promise<NovedadUsuario> {
  const respuesta = await fetch(`/api/mis_novedades/${encodeURIComponent(idNovedad)}`);
  const resultado = (await respuesta.json()) as RespuestaDetalleNovedad;
  if (!respuesta.ok || !resultado.success || !resultado.data) {
    throw new Error(resultado.message ?? "No se pudo consultar el detalle de tu novedad.");
  }
  return resultado.data;
}

export function useNovedadUsuario(idNovedad: string, identiUser: string) {
  return useQuery({
    queryKey: ["novedad-usuario", identiUser, idNovedad],
    queryFn: () => consultarNovedadUsuario(idNovedad),
    enabled: Boolean(idNovedad && identiUser),
  });
}

export function useNovedadesUsuario(identiUser: string) {
  return useQuery({
    queryKey: ["novedades-usuario", identiUser],
    queryFn: consultarNovedadesUsuario,
    enabled: Boolean(identiUser),
  });
}

async function consultarLecturasNovedad(idNovedad: string): Promise<LecturaDestinatario[]> {
  const respuesta = await fetch(
    `/api/mis_novedades/${encodeURIComponent(idNovedad)}/lecturas`,
  );
  const resultado = (await respuesta.json()) as RespuestaLecturasNovedad;
  if (!respuesta.ok || !resultado.success || !resultado.data) {
    throw new Error(resultado.message ?? "No se pudieron consultar las lecturas.");
  }
  return resultado.data;
}

export function useLecturasNovedad(
  idNovedad: string,
  identiUser: string,
  enabled: boolean,
) {
  return useQuery({
    queryKey: ["lecturas-novedad", identiUser, idNovedad],
    queryFn: () => consultarLecturasNovedad(idNovedad),
    enabled: Boolean(idNovedad && identiUser && enabled),
  });
}

async function consultarNovedadesRecibidas(): Promise<NovedadRecibida[]> {
  const respuesta = await fetch("/api/novedades_recibidas");
  const resultado = (await respuesta.json()) as RespuestaNovedades;
  if (!respuesta.ok || !resultado.success || !resultado.data) {
    throw new Error(resultado.message ?? "No se pudieron consultar las novedades recibidas.");
  }
  return resultado.data as NovedadRecibida[];
}

export function useNovedadesRecibidas(identiUser: string) {
  return useQuery({
    queryKey: ["novedades-recibidas", identiUser],
    queryFn: consultarNovedadesRecibidas,
    enabled: Boolean(identiUser),
  });
}

async function consultarResumenInicio(): Promise<ResumenInicio> {
  const respuesta = await fetch("/api/inicio/resumen");
  const resultado = (await respuesta.json()) as {
    success: boolean;
    data?: ResumenInicio;
    message?: string;
  };
  if (!respuesta.ok || !resultado.success || !resultado.data) {
    throw new Error(resultado.message ?? "No se pudo cargar el resumen de inicio.");
  }
  return resultado.data;
}

export function useResumenInicio(identiUser: string) {
  return useQuery({
    queryKey: ["resumen-inicio", identiUser],
    queryFn: consultarResumenInicio,
    enabled: Boolean(identiUser),
    staleTime: 20_000,
    refetchInterval: 60_000,
  });
}

async function consultarContadorNovedadesNoLeidas(): Promise<number> {
  const respuesta = await fetch("/api/novedades_recibidas/no_leidas/contador");
  const resultado = (await respuesta.json()) as RespuestaContadorNovedades;
  if (!respuesta.ok || !resultado.success || !resultado.data) {
    throw new Error(resultado.message ?? "No se pudo consultar el contador de novedades.");
  }
  return resultado.data.cantidad;
}

export function useContadorNovedadesNoLeidas(
  identiUser: string,
  habilitado = true,
) {
  return useQuery({
    queryKey: ["novedades-recibidas", "no-leidas", identiUser],
    queryFn: consultarContadorNovedadesNoLeidas,
    enabled: Boolean(identiUser) && habilitado,
    staleTime: 10_000,
    refetchInterval: 30_000,
  });
}

async function consultarContadorRespuestasNoLeidas(): Promise<number> {
  const respuesta = await fetch("/api/mis_novedades/respuestas/no_leidas/contador");
  const resultado = (await respuesta.json()) as RespuestaContadorNovedades;
  if (!respuesta.ok || !resultado.success || !resultado.data) {
    throw new Error(resultado.message ?? "No se pudo consultar el contador de respuestas.");
  }
  return resultado.data.cantidad;
}

export function useContadorRespuestasNoLeidas(
  identiUser: string,
  habilitado = true,
) {
  return useQuery({
    queryKey: ["respuestas-novedad", "no-leidas", identiUser],
    queryFn: consultarContadorRespuestasNoLeidas,
    enabled: Boolean(identiUser) && habilitado,
    staleTime: 10_000,
    refetchInterval: 20_000,
  });
}

async function consultarNovedadRecibida(idNovedad: string): Promise<NovedadRecibida> {
  const respuesta = await fetch(`/api/novedades/${encodeURIComponent(idNovedad)}`);
  const resultado = (await respuesta.json()) as RespuestaDetalleNovedad;
  if (!respuesta.ok || !resultado.success || !resultado.data) {
    throw new Error(resultado.message ?? "No se pudo consultar el detalle de la novedad.");
  }
  return resultado.data;
}

export function useNovedadRecibida(idNovedad: string, identiUser: string) {
  return useQuery({
    queryKey: ["novedad-recibida", identiUser, idNovedad],
    queryFn: () => consultarNovedadRecibida(idNovedad),
    enabled: Boolean(idNovedad && identiUser),
  });
}

async function enviarRespuestaNovedad({
  idNovedad,
  mensaje,
}: {
  idNovedad: string;
  mensaje: string;
}) {
  const respuesta = await fetch(
    `/api/novedades/${encodeURIComponent(idNovedad)}/respuestas`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mensaje }),
    },
  );
  const resultado = (await respuesta.json()) as RespuestaAccionNovedad;
  if (!respuesta.ok || !resultado.success) {
    throw new Error(resultado.message ?? "No se pudo enviar la respuesta.");
  }
  return resultado;
}

export function useResponderNovedad(identiUser: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: enviarRespuestaNovedad,
    onSuccess: async (_resultado, variables) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["novedades-recibidas", identiUser] }),
        queryClient.invalidateQueries({
          queryKey: ["novedad-recibida", identiUser, variables.idNovedad],
        }),
        queryClient.invalidateQueries({ queryKey: ["resumen-inicio", identiUser] }),
      ]);
    },
  });
}

async function marcarRespuestasNovedadComoLeidas(idNovedad: string) {
  const respuesta = await fetch(
    `/api/mis_novedades/${encodeURIComponent(idNovedad)}/respuestas/leidas`,
    { method: "POST" },
  );
  const resultado = (await respuesta.json()) as RespuestaAccionNovedad;
  if (!respuesta.ok || !resultado.success) {
    throw new Error(resultado.message ?? "No se pudieron marcar las respuestas como leídas.");
  }
  return resultado;
}

export function useMarcarRespuestasNovedadComoLeidas(identiUser: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: marcarRespuestasNovedadComoLeidas,
    onSuccess: async (_resultado, idNovedad) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["novedades-usuario", identiUser] }),
        queryClient.invalidateQueries({ queryKey: ["novedad-usuario", identiUser, idNovedad] }),
        queryClient.invalidateQueries({
          queryKey: ["respuestas-novedad", "no-leidas", identiUser],
        }),
        queryClient.invalidateQueries({ queryKey: ["resumen-inicio", identiUser] }),
      ]);
    },
  });
}

async function marcarNovedadComoLeida(idNovedad: string) {
  const respuesta = await fetch(`/api/novedades/${encodeURIComponent(idNovedad)}/leida`, {
    method: "POST",
  });
  const resultado = (await respuesta.json()) as RespuestaAccionNovedad;
  if (!respuesta.ok || !resultado.success) {
    throw new Error(resultado.message ?? "No se pudo marcar la novedad como leída.");
  }
  return resultado;
}

export function useMarcarNovedadComoLeida(identiUser: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: marcarNovedadComoLeida,
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["novedades-recibidas", identiUser] }),
        queryClient.invalidateQueries({
          queryKey: ["novedades-recibidas", "no-leidas", identiUser],
        }),
        queryClient.invalidateQueries({ queryKey: ["novedad-recibida", identiUser] }),
        queryClient.invalidateQueries({ queryKey: ["resumen-inicio", identiUser] }),
      ]);
    },
  });
}
