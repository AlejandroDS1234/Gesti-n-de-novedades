export const PERMISOS = {
  verNotificaciones: "notificaciones.ver",
  crearNovedades: "novedades.crear",
  verNovedadesPropias: "novedades.ver_propias",
  verNovedadesRecibidas: "novedades.ver_recibidas",
  responderNovedades: "novedades.responder",
  verRespuestasPendientes: "respuestas.ver_pendientes",
  verNovedadesRecibidasPendientes: "novedades_recibidas.ver_pendientes",
} as const;

export type Permiso = (typeof PERMISOS)[keyof typeof PERMISOS];

/** Consulta los permisos de sesión para decidir qué controles mostrar en pantalla. */
export function tienePermiso(
  permisos: string[] | undefined,
  permiso: Permiso,
): boolean {
  return permisos?.includes(permiso) ?? false;
}
