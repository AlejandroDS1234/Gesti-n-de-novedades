import { Outlet } from "react-router-dom";
import Sidebar from "../assets/components/Sidebar";
import Header from "../assets/components/Header";
import "../css/inicio.css";

function BaseAdministrador() {
    return ( 
    <div className="app-shell">
        <Sidebar opciones={[
            { nombre: "Tablero", icono: "▦", pagina: "/administrador/inicio" },
            { nombre: "Usuarios y fichas", icono: "☰", pagina: "/administrador/usuarios" },
            { nombre: "Instructores", icono: "♙", pagina: "/administrador/instructores" },
            { nombre: "Registrar", icono: "✎", pagina: "/administrador/registrar" },
            { nombre: "Inconsistencias de carga", icono: "!", pagina: "/administrador/inconsistencias" },
            { nombre: "Registrar dependencias", icono: "+", pagina: "/administrador/dependencias" },
            { nombre: "Mi perfil", icono: "♟", pagina: "/administrador/perfil" },
        ]} />
        <main className="main-area">
            <Header/>
            <div className="page-content">
            <Outlet />
            </div>
        </main>
    </div>
    );
}

export default BaseAdministrador;
