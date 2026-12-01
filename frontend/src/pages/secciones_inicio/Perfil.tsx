
import { useSesion } from "../../api/sesion";
import "../../css/inicio.css";

export default function Perfil() {
  const { data, isLoading, isError } = useSesion([
    "identi_user",
    "tipo_id_user",
    "nombre1_user",
    "nombre2_user",
    "apellido1_user",
    "apellido2_user",
    "fecha_naci_user",
    "genero_user",
    "correo_user",
    "estado_user",
    "nombre_rol",
  ]);

  if (isLoading) {
    return <section className="panel">Cargando información del perfil...</section>;
  }

  if (isError || !data?.success || !data?.data) {
    return <section className="panel">No se pudo cargar la información del usuario.</section>;
  }

  const usuario = data.data;

  const nombreCompleto = [
    usuario.nombre1_user,
    usuario.nombre2_user,
    usuario.apellido1_user,
    usuario.apellido2_user,
  ]
    .filter(Boolean)
    .join(" ");

  const iniciales = [
    usuario.nombre1_user?.[0],
    usuario.apellido1_user?.[0],
  ]
    .filter(Boolean)
    .join("")
    .toUpperCase();

  const campos = [
    ["Tipo de identificación", usuario.tipo_id_user],
    ["Número de identificación", usuario.identi_user],
    ["Primer nombre", usuario.nombre1_user],
    ["Segundo nombre", usuario.nombre2_user || "No registrado"],
    ["Primer apellido", usuario.apellido1_user],
    ["Segundo apellido", usuario.apellido2_user || "No registrado"],
    ["Fecha de nacimiento", usuario.fecha_naci_user],
    ["Género", usuario.genero_user],
    ["Correo electrónico", usuario.correo_user],
    ["Rol", usuario.nombre_rol],
  ];

  return (
    <section className="panel">
      <div className="panel-head">
        <div>
          <h3>Mi perfil</h3>
          <p className="muted">
            Información personal registrada en el sistema.
          </p>
        </div>
      </div>

      <div className="profile">
        <span className="profile-avatar">
          {iniciales || "U"}
        </span>

        <div>
          <h4>{nombreCompleto}</h4>
          <p className="muted">{usuario.nombre_rol}</p>
          <p className="muted">
            Estado de la cuenta:{" "}
            <strong>
              {usuario.estado_user ? "Activo" : "Inactivo"}
            </strong>
          </p>
        </div>
      </div>

      <div className="profile-details">
        <h4>Datos personales</h4>

        <div className="form-grid">
          {campos.map(([titulo, valor]) => (
            <div className="form-group" key={titulo}>
              <label>{titulo}</label>
              <input
                type="text"
                value={valor || "No registrado"}
                readOnly
              />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
