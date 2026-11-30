import { Navigate, Outlet } from "react-router-dom";
import { useSesion } from "../api/sesion";

// Deja pasar solo si el usuario logueado tiene el rol pedido.
// Si tiene otro rol lo manda a su propio inicio; si no hay sesión, al login.
function RutaPorRol({ rol }: { rol: string }) {
  const { data, isLoading, isError } = useSesion(["nombre_rol"]);

  if (isLoading) return <div>Cargando...</div>;
  if (isError || !data?.success) return <Navigate to="/login" replace />;

  const miRol = String(data.data?.nombre_rol ?? "").toLowerCase();
  if (!miRol) return <Navigate to="/login" replace />;
  if (miRol !== rol.toLowerCase()) {
    return (
      <Navigate
        to={`/${miRol}/inicio`}
        replace
        state={{ mensaje: "No tienes permiso para entrar a esa sección" }}
      />
    );
  }
  return <Outlet />;
}

export default RutaPorRol;
