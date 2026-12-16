import { useMemo, useState } from "react";
import { cambiarEstadoAprendiz, listUsuarios, restablecerContrasenaUsuario } from "../api";
import { Badge, EmptyState, Icon, PageHeader, useAsync } from "../components";
import { descargarPlantillaExcel } from "../plantillasExcel";

const POR_PAGINA = 8;

const normaliza = (t) =>
  String(t ?? "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");

export default function Usuarios({ go }) {
  const { data, error, loading } = useAsync(listUsuarios, []);
  const [texto, setTexto] = useState("");
  const [rol, setRol] = useState("todos");
  const [estado, setEstado] = useState("todos");
  const [pagina, setPagina] = useState(1);
  const [restableciendo, setRestableciendo] = useState(null);
  const [mensajeClave, setMensajeClave] = useState("");
  const [errorClave, setErrorClave] = useState("");
  const [estadosActualizados, setEstadosActualizados] = useState({});
  const [estadoActualizando, setEstadoActualizando] = useState(null);

  async function restablecerClave(identificacion) {
    setRestableciendo(identificacion);
    setMensajeClave("");
    setErrorClave("");
    try {
      await restablecerContrasenaUsuario(identificacion);
      setMensajeClave(`La contraseña de ${identificacion} ahora es sena001.`);
    } catch (e) {
      setErrorClave(e instanceof Error ? e.message : "No se pudo restablecer la contraseña.");
    } finally {
      setRestableciendo(null);
    }
  }

  async function alternarEstado(u) {
    setEstadoActualizando(u.id);
    setMensajeClave("");
    setErrorClave("");
    try {
      const respuesta = await cambiarEstadoAprendiz(u.id);
      setEstadosActualizados((actuales) => ({
        ...actuales,
        [u.id]: respuesta.data.estado_user ? "activo" : "inactivo",
      }));
      setMensajeClave(`El aprendiz ${u.documento} ahora está ${respuesta.data.estado_user ? "activo" : "inactivo"}.`);
    } catch (e) {
      setErrorClave(e instanceof Error ? e.message : "No se pudo actualizar el estado.");
    } finally {
      setEstadoActualizando(null);
    }
  }

  const filtrados = useMemo(() => {
    if (!data) return [];
    const q = normaliza(texto);
    return data.filter((u) => {
      const estadoUsuario = estadosActualizados[u.id] ?? u.estado;
      if (rol !== "todos" && u.rol !== rol) return false;
      if (estado !== "todos" && estadoUsuario !== estado) return false;
      if (!q) return true;
      return normaliza(`${u.nombres} ${u.apellidos} ${u.documento} ${u.correo} ${u.ficha}`).includes(q);
    });
  }, [data, texto, rol, estado, estadosActualizados]);

  const paginas = Math.max(1, Math.ceil(filtrados.length / POR_PAGINA));
  const actual = Math.min(pagina, paginas);
  const visibles = filtrados.slice((actual - 1) * POR_PAGINA, actual * POR_PAGINA);

  const cambia = (setter) => (e) => {
    setter(e.target.value);
    setPagina(1);
  };

  return (
    <>
      <PageHeader
        title="Usuarios"
        subtitle="Consulta, busca y filtra los usuarios registrados en el sistema."
        actions={
          <>
            <button className="btn btn-ghost" onClick={() => go("carga")}>
              <Icon name="upload" size={18} /> Cargar aprendices
            </button>
            <button className="btn btn-ghost" onClick={() => descargarPlantillaExcel("aprendices")}>
              Descargar plantilla
            </button>
            <button className="btn adm-btn-primary" onClick={() => go("formulario")}>
              <Icon name="plus" size={18} /> Nuevo usuario
            </button>
          </>
        }
      />

      <div className="card filters">
        <div className="adm-search-box">
          <Icon name="search" size={18} />
          <input
            type="search"
            placeholder="Buscar por nombre, documento, correo o ficha"
            value={texto}
            onChange={cambia(setTexto)}
            aria-label="Buscar usuarios"
          />
        </div>
        <select value={rol} onChange={cambia(setRol)} aria-label="Filtrar por rol">
          <option value="todos">Todos los roles</option>
          <option value="aprendiz">Aprendices</option>
          <option value="instructor">Instructores</option>
          <option value="coordinador">Coordinadores</option>
          <option value="administrador">Administradores</option>
        </select>
        <select value={estado} onChange={cambia(setEstado)} aria-label="Filtrar por estado">
          <option value="todos">Todos los estados</option>
          <option value="activo">Activos</option>
          <option value="inactivo">Inactivos</option>
        </select>
      </div>

      {loading && <p className="adm-muted">Cargando usuarios…</p>}
      {error && <EmptyState title="No pudimos cargar los usuarios" text={error} />}
      {mensajeClave && <p className="adm-muted" role="status">{mensajeClave}</p>}
      {errorClave && <p className="alert" role="alert">{errorClave}</p>}

      {!loading && !error && filtrados.length === 0 && (
        <EmptyState
          title="No hay usuarios con esos filtros"
          text="Cambia la búsqueda o los filtros, o registra un usuario nuevo."
          action={
            <button className="btn adm-btn-primary" onClick={() => go("formulario")}>
              Nuevo usuario
            </button>
          }
        />
      )}

      {!loading && !error && filtrados.length > 0 && (
        <div className="card">
          <div className="adm-table-wrap">
            <table className="clickable">
              <thead>
                <tr>
                  <th>Nombre</th>
                  <th>Documento</th>
                  <th>Correo</th>
                  <th>Rol</th>
                  <th>Ficha</th>
                  <th>Estado</th>
                  <th>Contraseña</th>
                </tr>
              </thead>
              <tbody>
                {visibles.map((u) => (
                  <tr key={u.id} onClick={() => go("detalle", { id: u.id })}>
                    <td>
                      <button className="row-link" onClick={(e) => { e.stopPropagation(); go("detalle", { id: u.id }); }}>
                        {u.nombres} {u.apellidos}
                      </button>
                    </td>
                    <td>{u.tipoDoc} {u.documento}</td>
                    <td>{u.correo}</td>
                    <td><Badge>{u.rol}</Badge></td>
                    <td>{u.ficha || "—"}</td>
                    <td>
                      {u.rol === "aprendiz" ? (
                        <button
                          type="button"
                          className="adm-state-button"
                          disabled={estadoActualizando !== null}
                          aria-label={`Cambiar estado de ${u.nombres} ${u.apellidos}`}
                          onClick={(e) => {
                            e.stopPropagation();
                            alternarEstado(u);
                          }}
                        >
                          {estadoActualizando === u.id ? "Actualizando…" : <Badge>{estadosActualizados[u.id] ?? u.estado}</Badge>}
                        </button>
                      ) : (
                        <Badge>{u.estado}</Badge>
                      )}
                    </td>
                    <td>
                      <button
                        className="btn btn-ghost btn-sm"
                        type="button"
                        disabled={restableciendo !== null}
                        aria-label={`Restablecer contraseña de ${u.nombres} ${u.apellidos}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          restablecerClave(u.id);
                        }}
                      >
                        {restableciendo === u.id ? "Restableciendo…" : "Restablecer"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <footer className="pager">
            <span className="adm-muted adm-small">
              {filtrados.length} {filtrados.length === 1 ? "usuario" : "usuarios"}
            </span>
            <div>
              <button className="btn btn-ghost btn-sm" disabled={actual === 1} onClick={() => setPagina(actual - 1)}>
                Anterior
              </button>
              <span className="adm-small pager-count">Página {actual} de {paginas}</span>
              <button className="btn btn-ghost btn-sm" disabled={actual === paginas} onClick={() => setPagina(actual + 1)}>
                Siguiente
              </button>
            </div>
          </footer>
        </div>
      )}
    </>
  );
}
