import { useEffect, useState } from "react";
import { PageHeader } from "../components";

const API = "/api/admin/inconsistencias";
const nombres = { usuarios: "Usuarios", areas: "Áreas", sedes: "Sedes", ambientes: "Ambientes" };

export default function Inconsistencias() {
  const [datos, setDatos] = useState({ duplicados: [], coordinadores_sin_area: [], instructores_sin_area: [], instructores_sin_coordinador: [], aprendices_sin_ficha: [], areas: [], fichas: [], coordinadores: [] });
  const [seleccionados, setSeleccionados] = useState({});
  const [areasElegidas, setAreasElegidas] = useState({});
  const [fichasElegidas, setFichasElegidas] = useState({});
  const [mensaje, setMensaje] = useState("");
  const [cargando, setCargando] = useState(true);

  async function cargar() {
    setCargando(true);
    try {
      const respuesta = await fetch(API);
      const cuerpo = await respuesta.json();
      if (!respuesta.ok || !cuerpo.success) throw new Error(cuerpo.message || "No se pudieron revisar las inconsistencias");
      setDatos(cuerpo.data || { duplicados: [], coordinadores_sin_area: [], instructores_sin_area: [], instructores_sin_coordinador: [], aprendices_sin_ficha: [], areas: [], fichas: [], coordinadores: [] });
      setSeleccionados({});
      setAreasElegidas({});
      setFichasElegidas({});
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

  async function asignarArea(tipo, registro) {
    const id_area = areasElegidas[`${tipo}:${registro.id}`];
    if (!id_area) return;
    setMensaje("");
    try {
      const respuesta = await fetch(`${API}/asignar-area`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tipo, id: registro.id, id_area }),
      });
      const cuerpo = await respuesta.json();
      if (!respuesta.ok || !cuerpo.success) throw new Error(cuerpo.message || "No se pudo asignar el área");
      setMensaje(cuerpo.message);
      await cargar();
    } catch (error) {
      setMensaje(error.message);
    }
  }

  async function asignarCoordinador(registro) {
    const id_coordinador = areasElegidas[`instructores_sin_coordinador:${registro.id}`];
    if (!id_coordinador) return;
    setMensaje("");
    try {
      const respuesta = await fetch(`${API}/asignar-coordinador`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: registro.id, id_coordinador }),
      });
      const cuerpo = await respuesta.json();
      if (!respuesta.ok || !cuerpo.success) throw new Error(cuerpo.message || "No se pudo asociar el coordinador");
      setMensaje(cuerpo.message);
      await cargar();
    } catch (error) {
      setMensaje(error.message);
    }
  }

  async function asignarFicha(registro) {
    const id_ficha = fichasElegidas[registro.id];
    if (!id_ficha) return;
    setMensaje("");
    try {
      const respuesta = await fetch(`${API}/asignar-ficha`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: registro.id, id_ficha }),
      });
      const cuerpo = await respuesta.json();
      if (!respuesta.ok || !cuerpo.success) throw new Error(cuerpo.message || "No se pudo asignar la ficha");
      setMensaje(cuerpo.message);
      await cargar();
    } catch (error) {
      setMensaje(error.message);
    }
  }

  async function eliminarCoordinador(registro) {
    if (!window.confirm(`¿Eliminar la cuenta del coordinador ${registro.nombre}? Sus instructores se conservarán y quedarán pendientes de reasignación.`)) return;
    setMensaje("");
    try {
      const respuesta = await fetch(`${API}/coordinadores/${encodeURIComponent(registro.id)}`, { method: "DELETE" });
      const cuerpo = await respuesta.json();
      if (!respuesta.ok || !cuerpo.success) throw new Error(cuerpo.message || "No se pudo eliminar el coordinador");
      setMensaje(cuerpo.message);
      await cargar();
    } catch (error) {
      setMensaje(error.message);
    }
  }

  const grupos = datos.duplicados || [];
  const sinArea = [
    { tipo: "coordinadores", registros: datos.coordinadores_sin_area || [] },
    { tipo: "instructores", registros: datos.instructores_sin_area || [] },
    { tipo: "instructores_sin_coordinador", registros: datos.instructores_sin_coordinador || [] },
  ]
    .filter((grupo) => grupo.registros.length);
  const aprendicesSinFicha = datos.aprendices_sin_ficha || [];
  const hayInconsistencias = grupos.length > 0 || sinArea.length > 0 || aprendicesSinFicha.length > 0;

  return (
    <div className="content">
      <PageHeader
        title="Inconsistencias de carga"
        subtitle="Revisa duplicados y completa las asociaciones pendientes de usuarios y dependencias."
        actions={<button className="btn btn-ghost" onClick={cargar} disabled={cargando}>Actualizar</button>}
      />
      <p className="adm-muted">Se revisan duplicados, aprendices sin ficha, coordinadores e instructores sin área, e instructores sin coordinador.</p>
      {mensaje && <p role="status" className="adm-muted">{mensaje}</p>}
      {cargando ? <p className="adm-muted">Revisando la base de datos...</p> : grupos.length === 0 ? (
        !hayInconsistencias && <section className="card"><h2 className="card-title">No se encontraron inconsistencias</h2><p className="adm-muted">La revisión no encontró duplicados ni asociaciones pendientes.</p></section>
      ) : null}
      {!cargando && grupos.length > 0 && (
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
      {!cargando && sinArea.map(({ tipo, registros }) => (
        <section className="card adm-inconsistencias" key={tipo}>
          <div className="adm-inconsistencia-header">
            <div><h2 className="card-title">{tipo === "coordinadores" ? "Coordinadores" : "Instructores"} sin {tipo === "instructores_sin_coordinador" ? "coordinador" : "área"}</h2><p className="adm-muted">{tipo === "instructores_sin_coordinador" ? "Asocia el instructor con el coordinador responsable." : tipo === "coordinadores" ? "Asigna un área o elimina la cuenta del coordinador." : "Asigna el área correspondiente para corregir estos registros."}</p></div>
            <span className="badge badge-yellow">{registros.length} registros</span>
          </div>
          {registros.map((registro) => {
            const clave = `${tipo}:${registro.id}`;
            const idArea = areasElegidas[clave] || "";
            const esSinCoordinador = tipo === "instructores_sin_coordinador";
            return (
              <div className="adm-duplicate-row" key={registro.id}>
                <span><strong>{registro.nombre || registro.id}</strong><small>Identificación: {registro.id}</small></span>
                <select aria-label={`${esSinCoordinador ? "Coordinador" : "Área"} para ${registro.nombre}`} value={idArea} onChange={(e) => setAreasElegidas({ ...areasElegidas, [clave]: e.target.value})}>
                  <option value="">Seleccionar {esSinCoordinador ? "coordinador" : "área"}...</option>
                  {esSinCoordinador
                    ? datos.coordinadores.map((item) => <option key={item.identi_user} value={item.identi_user}>{item.nombre} · {item.identi_user}</option>)
                    : datos.areas.map((area) => <option key={area.id_area} value={area.id_area}>{area.nom_area}</option>)}
                </select>
                <button className="btn adm-btn-primary btn-sm" disabled={!idArea} onClick={() => esSinCoordinador ? asignarCoordinador(registro) : asignarArea(tipo, registro)}>Asignar</button>
                {tipo === "coordinadores" && <button className="btn btn-ghost btn-sm btn-danger" onClick={() => eliminarCoordinador(registro)}>Eliminar</button>}
              </div>
            );
          })}
        </section>
      ))}
      {!cargando && aprendicesSinFicha.length > 0 && (
        <section className="card adm-inconsistencias">
          <div className="adm-inconsistencia-header">
            <div><h2 className="card-title">Aprendices sin ficha</h2><p className="adm-muted">Selecciona una ficha para completar la asociación.</p></div>
            <span className="badge badge-yellow">{aprendicesSinFicha.length} registros</span>
          </div>
          {aprendicesSinFicha.map((registro) => (
            <div className="adm-duplicate-row" key={registro.id}>
              <span><strong>{registro.nombre || registro.id}</strong><small>Identificación: {registro.id}</small></span>
              <select aria-label={`Ficha para ${registro.nombre}`} value={fichasElegidas[registro.id] || ""} onChange={(e) => setFichasElegidas({ ...fichasElegidas, [registro.id]: e.target.value })}>
                <option value="">Seleccionar ficha...</option>
                {datos.fichas.map((ficha) => <option key={ficha.id_ficha} value={ficha.id_ficha}>{ficha.id_ficha} · {ficha.nom_programa}</option>)}
              </select>
              <button className="btn adm-btn-primary btn-sm" disabled={!fichasElegidas[registro.id]} onClick={() => asignarFicha(registro)}>Asignar ficha</button>
            </div>
          ))}
        </section>
      )}
    </div>
  );
}
