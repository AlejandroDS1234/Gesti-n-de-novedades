import { useEffect, useState } from "react";
import { PageHeader } from "../components";

const API = "/api/admin/inconsistencias";
const nombres = { usuarios: "Usuarios", areas: "Áreas", sedes: "Sedes", ambientes: "Ambientes" };

export default function Inconsistencias() {
  const [grupos, setGrupos] = useState([]);
  const [seleccionados, setSeleccionados] = useState({});
  const [mensaje, setMensaje] = useState("");
  const [cargando, setCargando] = useState(true);

  async function cargar() {
    setCargando(true);
    try {
      const respuesta = await fetch(API);
      const cuerpo = await respuesta.json();
      if (!respuesta.ok || !cuerpo.success) throw new Error(cuerpo.message || "No se pudieron revisar las inconsistencias");
      setGrupos(cuerpo.data || []);
      setSeleccionados({});
    } catch (error) {
      setMensaje(error.message);
    } finally {
      setCargando(false);
    }
  }

  useEffect(() => { cargar(); }, []);

  function claveGrupo(grupo) {
    return `${grupo.tipo}:${grupo.registros.map((registro) => registro.id).join(",")}`;
  }

  function alternar(grupo, id) {
    const clave = claveGrupo(grupo);
    const actuales = seleccionados[clave] || [];
    setSeleccionados({
      ...seleccionados,
      [clave]: actuales.includes(id) ? actuales.filter((valor) => valor !== id) : [...actuales, id],
    });
  }

  async function eliminar(grupo) {
    const ids = seleccionados[claveGrupo(grupo)] || [];
    if (!ids.length) return;
    if (!window.confirm(`¿Eliminar ${ids.length} registro(s) duplicado(s) de ${nombres[grupo.tipo]}?`)) return;
    setMensaje("");
    try {
      const respuesta = await fetch(`${API}/${grupo.tipo}/eliminar`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ids }),
      });
      const cuerpo = await respuesta.json();
      if (!respuesta.ok || !cuerpo.success) throw new Error(cuerpo.message || "No se pudieron eliminar los registros");
      setMensaje(cuerpo.message);
      await cargar();
    } catch (error) {
      setMensaje(error.message);
    }
  }

  return (
    <div className="content">
      <PageHeader
        title="Inconsistencias de carga"
        subtitle="Busca datos repetidos y elimina los registros que ya no deban estar en la base de datos."
        actions={<button className="btn btn-ghost" onClick={cargar} disabled={cargando}>Actualizar</button>}
      />
      <p className="adm-muted">Se revisan correos de usuarios, nombres de áreas, sedes repetidas y ambientes con el mismo nombre dentro de una sede. Las claves principales ya están protegidas contra duplicados.</p>
      {mensaje && <p role="status" className="adm-muted">{mensaje}</p>}
      {cargando ? <p className="adm-muted">Revisando la base de datos...</p> : grupos.length === 0 ? (
        <section className="card"><h2 className="card-title">No se encontraron duplicados</h2><p className="adm-muted">La revisión no encontró inconsistencias en los datos comprobados.</p></section>
      ) : (
        <div className="adm-inconsistencias">
          {grupos.map((grupo) => {
            const clave = claveGrupo(grupo);
            const seleccion = seleccionados[clave] || [];
            return (
              <section className="card" key={clave}>
                <div className="adm-inconsistencia-header">
                  <div>
                    <h2 className="card-title">{nombres[grupo.tipo]} repetidos</h2>
                    <p className="adm-muted">{grupo.criterio}</p>
                  </div>
                  <span className="badge badge-yellow">{grupo.registros.length} registros</span>
                </div>
                <div className="adm-duplicate-list">
                  {grupo.registros.map((registro) => (
                    <label className="adm-duplicate-row" key={registro.id}>
                      <input type="checkbox" checked={seleccion.includes(registro.id)} onChange={() => alternar(grupo, registro.id)} />
                      <span><strong>{registro.nombre || registro.id}</strong><small>{registro.detalle}{grupo.tipo === "usuarios" ? ` · Documento: ${registro.id}` : ` · ID: ${registro.id}`}</small></span>
                    </label>
                  ))}
                </div>
                <button className="btn adm-btn-primary" disabled={!seleccion.length} onClick={() => eliminar(grupo)}>
                  Eliminar seleccionados ({seleccion.length})
                </button>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
