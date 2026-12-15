import { useState, useEffect } from "react";
import { useSesion } from "../../api/sesion";
import { useContadorNovedadesNoLeidas } from "../../api/novedades";
import { useNavigate, useLocation } from "react-router-dom";
import CambioContrasenaModal from "./CambioContrasenaModal";

export default function Header() {
  const TEMA_KEY = "cbi-tema";
  const [texto, setTexto] = useState("");
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [tema, setTema] = useState(() => {
    try {
      return localStorage.getItem(TEMA_KEY) || "oscuro";
    } catch {
      return "oscuro";
    }
  });
  const { data } = useSesion(["nombre_rol", "nombre1_user", "identi_user", "id_rol"]);
  const contadorNoLeidas = useContadorNovedadesNoLeidas(
    String(data?.data?.identi_user ?? ""),
  );
  const rolActual = pathname.split("/")[1];
  useEffect(() => {
    document.documentElement.dataset.tema = tema;
    localStorage.setItem(TEMA_KEY, tema);
  }, [tema]);

  //   function enviar(e) {
  //     e.preventDefault();
  //     onBuscar(texto.trim());
  //     setTexto("");
  //   }

  return (
    <>
      <header className="topbar">
        <form className="top-search">
          {/*onSubmit={enviar}*/}
          <span>⌕</span>
          <input
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            placeholder="Buscar en el sistema..."
          />
        </form>
        <div className="topbar-right">
          <button
            className="theme-toggle"
            onClick={() => setTema(tema === "oscuro" ? "claro" : "oscuro")}
            title={
              tema === "oscuro"
                ? "Cambiar a modo claro"
                : "Cambiar a modo oscuro"
            }
          >  
          {/* hi */}
            <span>{tema === "oscuro" ? "☀" : "☾"}</span>
            <span className="theme-label">
              {tema === "oscuro" ? "Modo claro" : "Modo oscuro"}
            </span>
          </button>
          {data?.data?.id_rol != 4 && 
          <button
            className="bell"
            type="button"
            aria-label="Notificaciones"
            onClick={() => navigate(`/${rolActual}/novedades_recibidas`)}
          >
            {contadorNoLeidas?.data === 0 ? (
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="24"
                height="24"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
                stroke-linecap="round"
                stroke-linejoin="round"
                className="lucide lucide-bell preview-icon"
              >
                <path d="M10.268 21a2 2 0 0 0 3.464 0" />
                <path d="M3.262 15.326A1 1 0 0 0 4 17h16a1 1 0 0 0 .74-1.673C19.41 13.956 18 12.499 18 8A6 6 0 0 0 6 8c0 4.499-1.411 5.956-2.738 7.326" />
              </svg>
            ) : (
              <div className="flex items-center gap-1 relative">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="24"
                height="24"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
                stroke-linecap="round"
                stroke-linejoin="round"
                className="lucide lucide-bell-ring preview-icon animate-bounce"
              >
                <path d="M10.268 21a2 2 0 0 0 3.464 0" />
                <path d="M22 8c0-2.3-.8-4.3-2-6" />
                <path d="M3.262 15.326A1 1 0 0 0 4 17h16a1 1 0 0 0 .74-1.673C19.41 13.956 18 12.499 18 8A6 6 0 0 0 6 8c0 4.499-1.411 5.956-2.738 7.326" />
                <path d="M4 2C2.8 3.7 2 5.7 2 8" />
              </svg>
              
                <span className="notification-badge">{contadorNoLeidas.data}</span>
            
              </div>
            )}
          </button>
}
          <button
            className="user-chip"
            onClick={() => {
              navigate(`/${rolActual}/perfil`);
            }}
          >
            <span className="user-avatar">JS</span>
            <span className="user-info">
              <strong>{data?.data.nombre1_user}</strong>
              <small>{data?.data.nombre_rol}</small>
            </span>
            <span className="chevron">⌄</span>
          </button>
        </div>
      </header>
      <CambioContrasenaModal />
    </>
  );
}
