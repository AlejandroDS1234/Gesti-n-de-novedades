import type { NovedadRecibida, NovedadUsuario } from "../api/novedades";

export function normalizarBusqueda(valor: unknown): string {
  return String(valor ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase("es-CO")
    .trim();
}

function valorComoTexto(valor: unknown): string {
  if (Array.isArray(valor)) return valor.map(valorComoTexto).join(" ");
  if (valor && typeof valor === "object") {
    return Object.values(valor).map(valorComoTexto).join(" ");
  }
  return String(valor ?? "");
}

export function textoBuscableNovedad(novedad: NovedadUsuario): string {
  return normalizarBusqueda([
    novedad.tipo_nombre,
    novedad.categoria_nombre,
    novedad.autor?.nombre_user,
    novedad.fecha_registro,
    ...Object.values(novedad.datos ?? {}).map(valorComoTexto),
    ...(novedad.respuestas ?? []).map((respuesta) => respuesta.mensaje),
  ].join(" "));
}

export function tiposDeNovedades(novedades: NovedadUsuario[]): string[] {
  return [...new Set(novedades.map((novedad) => novedad.tipo_nombre).filter(Boolean))]
    .sort((a, b) => a.localeCompare(b, "es-CO"));
}

export function categoriasDeNovedades(
  novedades: NovedadUsuario[],
  tipoSeleccionado: string,
): string[] {
  return [...new Set(novedades
    .filter((novedad) => tipoSeleccionado === "todos" || novedad.tipo_nombre === tipoSeleccionado)
    .map((novedad) => novedad.categoria_nombre)
    .filter((categoria): categoria is string => Boolean(categoria)))]
    .sort((a, b) => a.localeCompare(b, "es-CO"));
}

export function mostrarFechaNovedad(fecha: string | null | undefined): string {
  if (!fecha) return "Sin fecha";
  const fechaConvertida = new Date(fecha);
  if (Number.isNaN(fechaConvertida.getTime())) return fecha;
  return new Intl.DateTimeFormat("es-CO", {
    dateStyle: "short",
    timeStyle: "short",
  }).format(fechaConvertida);
}

export function estaLeida(novedad: NovedadRecibida): boolean {
  return Boolean(novedad.destinatarios?.[0]?.leido);
}
