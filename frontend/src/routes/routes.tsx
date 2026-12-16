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
import BaseCoordinador from "./BaseCoordinador";
import Perfil from "../pages/secciones_inicio/Perfil";
import MisNovedades from "../pages/secciones_inicio/MisNovedades";
import DetalleNovedadPropia from "../pages/secciones_inicio/DetalleNovedadPropia";
import NovedadesRecibidas from "../pages/secciones_inicio/NovedadesRecibidas";
import DetalleNovedadRecibida from "../pages/secciones_inicio/DetalleNovedadRecibida";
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
    InstructoresAdmin,
    CargaCoordinadoresAdmin,
    CargaInstructoresAdmin,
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
                    <Route path="mis_novedades/:id" element={<DetalleNovedadPropia />} />
                    <Route path="novedades_recibidas" element={<NovedadesRecibidas />} />
                    <Route path="novedades_recibidas/:id" element={<DetalleNovedadRecibida />} />
                    <Route path="perfil" element={<Perfil />} />
                </Route>
                <Route path="/aprendiz" element={<BaseAprendiz/>}>
                    <Route index element={<Navigate to="inicio" replace />} />
                    <Route path="inicio" element={<Inicio />}/>
                    <Route path="nueva_novedad" element={<NuevaNovedad />} />
                    <Route path="mis_novedades" element={<MisNovedades />} />
                    <Route path="mis_novedades/:id" element={<DetalleNovedadPropia />} />
                    <Route path="perfil" element={<Perfil />} />
                </Route>
                <Route element={<RutaPorRol rol="coordinador" />}>
                    <Route path="/coordinador" element={<BaseCoordinador />}>
                        <Route index element={<Navigate to="inicio" replace />} />
                        <Route path="inicio" element={<Inicio />} />
                        <Route path="novedades_recibidas" element={<NovedadesRecibidas />} />
                        <Route path="novedades_recibidas/:id" element={<DetalleNovedadRecibida />} />
                        <Route path="perfil" element={<Perfil />} />
                    </Route>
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
                        <Route path="registrar/coordinadores/carga" element={<CargaCoordinadoresAdmin />} />
                        <Route path="inconsistencias" element={<InconsistenciasAdmin />} />
                        <Route path="instructores" element={<InstructoresAdmin />} />
                        <Route path="instructores/carga" element={<CargaInstructoresAdmin />} />
                        <Route path="dependencias" element={<DependenciasAdmin />} />
                        <Route path="perfil" element={<Perfil />} />
                    </Route>
                </Route>
            </Route>
        </ReactRoutes>
    )
}

export default Routes; 
