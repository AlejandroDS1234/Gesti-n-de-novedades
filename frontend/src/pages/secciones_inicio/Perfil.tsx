import { useSesion, usePerfil } from "../../api/sesion";
import "../../css/inicio.css";

type Ficha = { id_ficha: string; nom_programa: string };
type Competencia = Ficha & { id_competencia: string; nom_competencia: string };

export default function Perfil() {
  const sesion = useSesion([
    "identi_user", "tipo_id_user", "nombre1_user", "nombre2_user",
    "apellido1_user", "apellido2_user", "fecha_naci_user", "genero_user",
    "correo_user", "estado_user", "nombre_rol",
  ]);
  const adicional = usePerfil();

  if (sesion.isLoading || adicional.isLoading) {
    return <section className="panel"><p>Cargando información del perfil...</p></section>;
  }
  if (sesion.isError || adicional.isError || !sesion.data?.success || !sesion.data?.data) {
    return <section className="panel"><div className="empty-state"><h4>No se pudo cargar el perfil</h4><p>Comprueba tu conexión e inténtalo nuevamente.</p></div></section>;
  }

  const usuario = sesion.data.data;
  const informacion = adicional.data?.data?.informacion_rol ?? {};
  const rol = String(usuario.nombre_rol ?? "").toLowerCase();
  const nombreCompleto = [usuario.nombre1_user, usuario.nombre2_user, usuario.apellido1_user, usuario.apellido2_user].filter(Boolean).join(" ");
  const iniciales = [usuario.nombre1_user?.[0], usuario.apellido1_user?.[0]].filter(Boolean).join("").toUpperCase();
  const campos = [
    ["Tipo de identificación", usuario.tipo_id_user],
    ["Número de identificación", usuario.identi_user],
    ["Primer nombre", usuario.nombre1_user],
    ["Segundo nombre", usuario.nombre2_user],
    ["Primer apellido", usuario.apellido1_user],
    ["Segundo apellido", usuario.apellido2_user],
    ["Fecha de nacimiento", usuario.fecha_naci_user],
    ["Género", usuario.genero_user],
    ["Correo electrónico", usuario.correo_user],
    ["Rol", usuario.nombre_rol],
  ];

  return (
    <section className="panel profile-page">
      <div className="panel-head"><div><h3>Mi perfil</h3><p className="muted">Consulta la información registrada en el sistema.</p></div></div>
      <div className="profile">
        <span className="profile-avatar">{iniciales || "U"}</span>
        <div><h4>{nombreCompleto}</h4><p className="muted">{usuario.nombre_rol}</p><p className="muted">Estado de la cuenta: <strong>{usuario.estado_user ? "Activo" : "Inactivo"}</strong></p></div>
      </div>
      <div className="profile-details">
        <h4>Datos personales</h4>
        <div className="form-grid">
          {campos.map(([titulo, valor]) => <div className="form-group" key={titulo}><label>{titulo}</label><input type="text" value={valor || "No registrado"} readOnly /></div>)}
        </div>
      </div>

      {rol === "aprendiz" && (
        <div className="profile-details profile-role-details">
          <h4>Información de formación</h4>
          {informacion.ficha ? (
            <div className="profile-role-card"><span className="muted">Ficha asignada</span><strong>{informacion.ficha.id_ficha}</strong><p>{informacion.ficha.nom_programa}</p></div>
          ) : <p className="muted">No hay una ficha asociada a este usuario.</p>}
        </div>
      )}

      {rol === "instructor" && (
        <div className="profile-details profile-role-details">
          <h4>Fichas y competencias atendidas</h4>
          {informacion.tipo_vinculacion && <p className="muted">Tipo de vinculación: <strong>{informacion.tipo_vinculacion}</strong></p>}
          {informacion.area && <p className="muted">Área: <strong>{informacion.area.nom_area}</strong></p>}
          {informacion.fichas?.length ? (
            <div className="table-wrap"><table className="notice-table"><thead><tr><th>Ficha</th><th>Programa</th><th>Competencia</th></tr></thead><tbody>{informacion.fichas.map((f: Competencia, index: number) => <tr key={`${f.id_ficha}-${f.id_competencia}-${index}`}><td>{f.id_ficha}</td><td>{f.nom_programa}</td><td>{f.nom_competencia}</td></tr>)}</tbody></table></div>
          ) : <p className="muted">No hay fichas o competencias asociadas a este instructor.</p>}
        </div>
      )}

      {rol === "coordinador" && (
        <div className="profile-details profile-role-details"><h4>Información del área</h4>{informacion.area ? <div className="profile-role-card"><span className="muted">Área asignada</span><strong>{informacion.area.nom_area}</strong><p>Código: {informacion.area.id_area}</p></div> : <p className="muted">No hay un área asociada a este usuario.</p>}</div>
      )} 
      {rol === "administrador" && <div className="profile-details profile-role-details"><h4>Información del rol</h4><p className="muted">Tu cuenta tiene permisos de administración del sistema.</p></div>}
    </section>
  );
}
