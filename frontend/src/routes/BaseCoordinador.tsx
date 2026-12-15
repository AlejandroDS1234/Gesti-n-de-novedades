import { Outlet } from "react-router-dom";
import Sidebar from "../assets/components/Sidebar";
import Header from "../assets/components/Header";
import "../css/inicio.css";

export default function BaseCoordinador() {
  return (
    <div className="app-shell">
      <Sidebar opciones={[
        { nombre: "Inicio", icono: "⌂", pagina: "/coordinador/inicio" },
        { nombre: "Novedades recibidas", icono: "🔔︎", pagina: "/coordinador/novedades_recibidas" },
        { nombre: "Mi perfil", icono: "♙", pagina: "/coordinador/perfil" },
      ]} />
      <main className="main-area">
        <Header />
        <div className="page-content">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
