import { useQuery } from "@tanstack/react-query";
import type {
  FuenteOpciones,
  OpcionCampo,
} from "../pages/registrar_novedad/formularios/catalogo_tipos_novedades";

type RespuestaOpciones = {
  success: boolean;
  data?: OpcionCampo[];
  message?: string;
};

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
  console.log(body.data);
  return body.data;
}

/** Consulta catálogos de prueba y solo ejecuta consultas dependientes con padre seleccionado. */
export function useOpcionesNovedad(
  fuente: FuenteOpciones | undefined,
  padreId?: string,
) {
  const fuenteSinPadre = fuente === "sedes" || fuente === "plataformas";
  return useQuery({
    queryKey: ["opciones-novedad-prueba", fuente, padreId],
    queryFn: () => consultarOpciones(fuente!, padreId),
    enabled: Boolean(fuente) && (fuenteSinPadre || Boolean(padreId)),
    staleTime: 60_000,
  });
}
