import { Route, Routes as ReactRoutes, Navigate } from "react-router-dom";
import RutasProtegidas from "./rutasProtegidas";
import Index from "../pages/PageIndex";
import Login from "../pages/login";
import Inicio from "../pages/secciones_inicio/inicio_seccion.tsx";
import RegistAdmin from "../pages/regist_admin";
import NuevaNovedad from "../pages/registrar_novedad/registrar_novedad";
import BaseInstructor from "./BaseInstructor";
import BaseAprendiz from "./BaseAprendiz";
import BaseAdministrador from "./BaseAdministrador"
import Perfil from "../pages/secciones_inicio/Perfil";
import MisNovedades from "../pages/secciones_inicio/MisNovedades";
import RutaPorRol from "./RutaPorRol";
import {
    TableroAdmin,
    UsuariosAdmin,
    CargaUsuariosAdmin,
    ResultadoCargaAdmin,
    DetalleUsuarioAdmin,
    FormularioUsuarioAdmin,
    DependenciasAdmin,
    InconsistenciasAdmin,
} from "../admin/PaginasAdmin";


function Routes() {
    return (
        <ReactRoutes>
            <Route path="/" element={<Index />} />
            <Route path="/login" element={<Login />} />
            <Route element={<RutasProtegidas rutaVerificar="/sesion" />}>
                <Route path="/instructor" element={<BaseInstructor />}>
                    <Route index element={<Navigate to="inicio" replace />} />
                    <Route path="inicio" element={<Inicio />}/>
                    <Route path="nueva_novedad" element={<NuevaNovedad />} />
                    <Route path="mis_novedades" element={<MisNovedades />} />
                    <Route path="perfil" element={<Perfil />} />
                </Route>
                <Route path="/aprendiz" element={<BaseAprendiz/>}>
                    <Route index element={<Navigate to="inicio" replace />} />
                    <Route path="inicio" element={<Inicio />}/>
                    <Route path="nueva_novedad" element={<NuevaNovedad />} />
                    <Route path="mis_novedades" element={<MisNovedades />} />
                    <Route path="perfil" element={<Perfil />} />
                </Route>
                {/* Solo el rol Administrador entra aquí */}
                <Route element={<RutaPorRol rol="administrador" />}>
                    <Route path="/administrador" element={<BaseAdministrador/>}>
                        <Route index element={<Navigate to="inicio" replace />} />
                        <Route path="inicio" element={<TableroAdmin />} />
                        <Route path="usuarios" element={<UsuariosAdmin />} />
                        <Route path="usuarios/carga" element={<CargaUsuariosAdmin />} />
                        <Route path="usuarios/resultado" element={<ResultadoCargaAdmin />} />
                        <Route path="usuarios/nuevo" element={<FormularioUsuarioAdmin />} />
                        <Route path="usuarios/:id" element={<DetalleUsuarioAdmin />} />
                        <Route path="usuarios/:id/editar" element={<FormularioUsuarioAdmin />} />
                        <Route path="registrar" element={<RegistAdmin />} />
                        <Route path="inconsistencias" element={<InconsistenciasAdmin />} />
                        <Route path="dependencias" element={<DependenciasAdmin />} />
                        <Route path="perfil" element={<Perfil />} />
                    </Route>
                </Route>
            </Route>
        </ReactRoutes>
    )
}

export default Routes; 
