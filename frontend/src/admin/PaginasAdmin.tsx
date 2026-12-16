import { useEffect, useState, type ReactNode } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import "./admin.css";
import Dashboard from "./pages/Dashboard";
import Usuarios from "./pages/Usuarios";
import CargaUsuarios from "./pages/CargaUsuarios";
import ResultadoCarga from "./pages/ResultadoCarga";
import DetalleUsuario from "./pages/DetalleUsuario";
import FormularioUsuario from "./pages/FormularioUsuario";
import Dependencias from "./pages/Dependencias";
import Inconsistencias from "./pages/Inconsistencias";
import Instructores from "./pages/Instructores";
import CargaCoordinadores from "./pages/CargaCoordinadores";
import CargaInstructores from "./pages/CargaInstructores";

const BASE = "/administrador";

// Las pantallas del módulo llaman go("usuarios"), go("detalle", { id }), etc.
// Aquí ese "go" se traduce a rutas reales de react-router.
function useIrA() {
  const navigate = useNavigate();
  return (nombre: string, params: { id?: number | string; resultado?: unknown } = {}) => {
    const { id, resultado } = params;
    switch (nombre) {
      case "dashboard":
        navigate(`${BASE}/inicio`);
        break;
      case "usuarios":
        navigate(`${BASE}/usuarios`);
        break;
      case "carga":
        navigate(`${BASE}/usuarios/carga`);
        break;
      case "resultado":
        navigate(`${BASE}/usuarios/resultado`, { state: { resultado } });
        break;
      case "detalle":
        navigate(`${BASE}/usuarios/${id}`);
        break;
      case "formulario":
        navigate(id != null ? `${BASE}/usuarios/${id}/editar` : `${BASE}/usuarios/nuevo`);
        break;
    }
    window.scrollTo?.(0, 0);
  };
}

// El Header del proyecto cambia data-tema ("claro" | "oscuro") en <html>.
// Lo seguimos para los estilos del módulo que dependen de data-theme.
function useTemaAdmin() {
  const leer = () => (document.documentElement.dataset.tema === "claro" ? "light" : "dark");
  const [tema, setTema] = useState(leer);
  useEffect(() => {
    const observador = new MutationObserver(() => setTema(leer()));
    observador.observe(document.documentElement, { attributes: true, attributeFilter: ["data-tema"] });
    return () => observador.disconnect();
  }, []);
  return tema;
}

function Marco({ children }: { children: ReactNode }) {
  const tema = useTemaAdmin();
  return (
    <div className="adm adm-embebido" data-theme={tema}>
      {children}
    </div>
  );
}

export function TableroAdmin() {
  return (
    <Marco>
      <Dashboard />
    </Marco>
  );
}

export function UsuariosAdmin() {
  const go = useIrA();
  return (
    <Marco>
      <Usuarios go={go} />
    </Marco>
  );
}

export function CargaUsuariosAdmin() {
  const go = useIrA();
  return (
    <Marco>
      <CargaUsuarios go={go} />
    </Marco>
  );
}

export function ResultadoCargaAdmin() {
  const go = useIrA();
  const { state } = useLocation();
  return (
    <Marco>
      <ResultadoCarga go={go} resultado={state?.resultado} />
    </Marco>
  );
}

export function DetalleUsuarioAdmin() {
  const go = useIrA();
  const { id } = useParams();
  return (
    <Marco>
      <DetalleUsuario go={go} id={id} />
    </Marco>
  );
}

export function FormularioUsuarioAdmin() {
  const go = useIrA();
  const { id } = useParams();
  return (
    <Marco>
      <FormularioUsuario key={id ?? "nuevo"} go={go} id={id} />
    </Marco>
  );
}

export function DependenciasAdmin() {
  return (
    <Marco>
      <Dependencias />
    </Marco>
  );
}

export function InconsistenciasAdmin() {
  return (
    <Marco>
      <Inconsistencias />
    </Marco>
  );
}

export function InstructoresAdmin() {
  return (
    <Marco>
      <Instructores />
    </Marco>
  );
}

export function CargaCoordinadoresAdmin() {
  const navigate = useNavigate();
  return (
    <Marco>
      <CargaCoordinadores onCancelar={() => navigate(`${BASE}/registrar`)} />
    </Marco>
  );
}

export function CargaInstructoresAdmin() {
  const navigate = useNavigate();
  return (
    <Marco>
      <CargaInstructores onCancelar={() => navigate(`${BASE}/instructores`)} />
    </Marco>
  );
}
