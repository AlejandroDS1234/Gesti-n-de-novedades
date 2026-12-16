
import { useQuery, useMutation } from "@tanstack/react-query";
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

export type DatoNovedad = string | string[] | { id: string; nombre: string };

export type NovedadUsuario = {
  _id: string;
  fecha_registro: string;
  tipo_nombre: string;
  categoria_nombre?: string;
  datos: Record<string, DatoNovedad>;
  autor?: { identi_user?: string; nombre_user?: string };
  estado?: string | number;
  destinatarios?: {
    identi_user?: string;
    nombre_user?: string;
    leido?: boolean;
    fecha_lectura?: string | null;
  }[];
  respuestas?: {
    id_respuesta?: string;
    identi_user?: string;
    mensaje?: string;
    fecha?: string;
    soportes?: {
      nombre_original?: string;
      nombre_guardado?: string;
      tipo_mime?: string;
      tamano_bytes?: number;
    }[];
  }[];
  soportes?: {
    nombre_original?: string;
    nombre_guardado?: string;
    tipo_mime?: string;
    tamano_bytes?: number;
  }[];
};

type RespuestaNovedades = {
  success: boolean;
  data?: NovedadUsuario[];
  message?: string;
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
  return body.data;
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
  return useMutation({
    mutationFn: (datos: FormData) => enviarNovedad(datos),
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

export function useNovedadesUsuario(identiUser: string) {
  return useQuery({
    queryKey: ["novedades-usuario", identiUser],
    queryFn: consultarNovedadesUsuario,
    enabled: Boolean(identiUser),
  });
}
