import type { NovedadRecibida } from "../api/novedades";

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
