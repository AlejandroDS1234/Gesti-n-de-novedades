import { useState } from "react";
import { eliminarUsuario, getUsuario } from "../api";
import { Badge, EmptyState, Icon, PageHeader, useAsync } from "../components";

const TIPOS_DOC = { CC: "Cédula de ciudadanía", TI: "Tarjeta de identidad", CE: "Cédula de extranjería" };

function Dato({ label, children }) {
  return (
    <div className="dato">
      <dt>{label}</dt>
      <dd>{children || "—"}</dd>
    </div>
  );
}

export default function DetalleUsuario({ go, id }) {
  const { data: u, error, loading } = useAsync(() => getUsuario(id), [id]);
  const [errorEliminar, setErrorEliminar] = useState("");
  const [eliminando, setEliminando] = useState(false);

  async function eliminar() {
    if (!window.confirm(`¿Eliminar la cuenta de ${u.nombres} ${u.apellidos}?`)) return;
    setEliminando(true);
    setErrorEliminar("");
    try {
      await eliminarUsuario(u.documento);
      go("usuarios");
    } catch (e) {
      setErrorEliminar(e instanceof Error ? e.message : "No se pudo eliminar el usuario");
    } finally {
      setEliminando(false);
    }
  }

  if (loading) return <p className="adm-muted">Cargando usuario…</p>;
  if (error)
    return (
      <EmptyState
        title="No pudimos mostrar este usuario"
        text={error}
        action={<button className="btn adm-btn-primary" onClick={() => go("usuarios")}>Volver a usuarios</button>}
      />
    );

  return (
    <>
      <PageHeader
        title={`${u.nombres} ${u.apellidos}`}
        subtitle="Información completa del usuario."
        onBack={() => go("usuarios")}
        actions={
          <>
            <button className="btn adm-btn-primary" onClick={() => go("formulario", { id: u.id })}>
              <Icon name="edit" size={18} /> Editar usuario
            </button>
            <button className="btn btn-danger" onClick={eliminar} disabled={eliminando}>
              {eliminando ? "Eliminando..." : "Eliminar usuario"}
            </button>
          </>
        }
      />

      {errorEliminar && <p className="error-message" role="alert">{errorEliminar}</p>}
      <div className="grid grid-detail">
        <section className="card">
          <h2 className="card-title">Datos personales</h2>
          <dl className="datos">
            <Dato label="Nombres">{u.nombres}</Dato>
            <Dato label="Apellidos">{u.apellidos}</Dato>
            <Dato label="Tipo de documento">{TIPOS_DOC[u.tipoDoc] || u.tipoDoc}</Dato>
            <Dato label="Número de documento">{u.documento}</Dato>
            <Dato label="Correo">{u.correo}</Dato>
            <Dato label="Teléfono">{u.telefono}</Dato>
          </dl>
        </section>

        <section className="card">
          <h2 className="card-title">Cuenta en el sistema</h2>
          <dl className="datos">
            <Dato label="Rol"><Badge>{u.rol}</Badge></Dato>
            <Dato label="Estado de la cuenta"><Badge>{u.estado}</Badge></Dato>
            {u.rol === "coordinador" && <Dato label="Área">{u.area || "Sin área asignada"}</Dato>}
            {u.rol === "aprendiz" && <Dato label="Ficha">{u.ficha}</Dato>}
          </dl>
        </section>
      </div>
    </>
  );
}
