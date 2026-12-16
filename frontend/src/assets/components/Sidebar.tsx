import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useCerrarSesion } from "../../api/sesion";

type Sidebarprops = {
    opciones: { nombre: string; icono: string; pagina: string }[];
    children?: React.ReactNode;
}
 
export default function Sidebar({ opciones, children }:  Sidebarprops ) {
  const { mutate: cerrarSesion, isPending } = useCerrarSesion()
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const [menuMovilAbierto, setMenuMovilAbierto] = useState(false);

  useEffect(() => {
    setMenuMovilAbierto(false);
  }, [pathname]);

  useEffect(() => {
    if (!menuMovilAbierto) return;

    const overflowAnterior = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    function cerrarConEscape(evento: KeyboardEvent) {
      if (evento.key === "Escape") setMenuMovilAbierto(false);
    }
    window.addEventListener("keydown", cerrarConEscape);

    return () => {
      document.body.style.overflow = overflowAnterior;
      window.removeEventListener("keydown", cerrarConEscape);
    };
  }, [menuMovilAbierto]);

  function abrirPagina(pagina: string) {
    setMenuMovilAbierto(false);
    navigate(pagina);
  }
  return (
    <>
    <div className="sidebar" aria-hidden="true" />
    <button
      className="mobile-menu-toggle"
      type="button"
      aria-label={menuMovilAbierto ? "Cerrar menú de navegación" : "Abrir menú de navegación"}
      aria-expanded={menuMovilAbierto}
      aria-controls="navegacion-principal"
      onClick={() => setMenuMovilAbierto((abierto) => !abierto)}
    >
      <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
        {menuMovilAbierto ? <path d="m6 6 12 12M18 6 6 18" /> : <path d="M4 6h16M4 12h16M4 18h16" />}
      </svg>
    </button>
    {menuMovilAbierto && (
      <button
        className="mobile-sidebar-backdrop"
        type="button"
        aria-label="Cerrar menú de navegación"
        tabIndex={-1}
        onClick={() => setMenuMovilAbierto(false)}
      />
    )}
    <aside
      id="navegacion-principal"
      className={`sidebar fixed${menuMovilAbierto ? " is-mobile-open" : ""}`}
      aria-label="Navegación principal"
    >
      <div className="brand">
        <div className="sena-logo">SENA</div>
        <h1>CBI Palmira</h1>
        <p>Centro de Biotecnología Industrial</p>
      </div>
      {children}
      <nav className="side-nav">
        {opciones.map((op) => (
          <button key={op.nombre}
            className={pathname === op.pagina || pathname.startsWith(op.pagina + "/") ? "nav-item active" : "nav-item"}
            onClick={() => abrirPagina(op.pagina)}>
            <span className="nav-icon">{op.icono}</span>
            <span>{op.nombre}</span>
          </button>
        ))}
      </nav>
        <button className="nav-item logout" onClick={() => {
          const confirmacio = confirm("¿Estás seguro de que deseas cerrar sesión?");
          if (!confirmacio) return;
          setMenuMovilAbierto(false);
          cerrarSesion()
          }} disabled={isPending}>
          <span className="nav-icon">⇥</span>
          <span>{isPending ? "Cerrando sesión..." : "Cerrar sesión"}</span>
        </button>
    </aside>
    </>
  );
}
