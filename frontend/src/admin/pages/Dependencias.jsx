import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Field, PageHeader } from "../components";

const API = "/api/admin/dependencias";

export default function Dependencias() {
  const queryClient = useQueryClient();
  const [datos, setDatos] = useState({ areas: [], sedes: [], ambientes: [], ciudades: [] });
  const [mensaje, setMensaje] = useState("");
  const [cargando, setCargando] = useState(true);
  const [area, setArea] = useState("");
  const [sede, setSede] = useState({ nombre: "", direccion: "", id_ciudad: "" });
  const [ambiente, setAmbiente] = useState({ id: "", nombre: "", id_sede: "" });

  async function cargar() {
    setCargando(true);
    try {
      const respuesta = await fetch(API);
      const cuerpo = await respuesta.json();
      if (!respuesta.ok || !cuerpo.success) throw new Error(cuerpo.message || "No se pudieron cargar las dependencias");
      setDatos(cuerpo.data);
    } catch (error) {
      setMensaje(error.message);
    } finally {
      setCargando(false);
    }
  }

  useEffect(() => { cargar(); }, []);

  async function guardar(url, cuerpo) {
    setMensaje("");
    try {
      const respuesta = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(cuerpo),
      });
      const resultado = await respuesta.json();
      if (!respuesta.ok || !resultado.success) throw new Error(resultado.message || "No se pudo guardar");
      setMensaje(resultado.message);
      await cargar();
      queryClient.invalidateQueries({ queryKey: ["opciones-novedad-prueba"] });
      return true;
    } catch (error) {
      setMensaje(error.message);
      return false;
    }
  }

  async function eliminar(tipo, id, nombre) {
    if (!window.confirm(`¿Eliminar ${nombre}?`)) return;
    setMensaje("");
    try {
      const respuesta = await fetch(`${API}/${tipo}/${encodeURIComponent(id)}`, { method: "DELETE" });
      const resultado = await respuesta.json();
      if (!respuesta.ok || !resultado.success) throw new Error(resultado.message || "No se pudo eliminar");
      setMensaje(resultado.message);
      await cargar();
      queryClient.invalidateQueries({ queryKey: ["opciones-novedad-prueba"] });
    } catch (error) {
      setMensaje(error.message);
    }
  }

  return (
    <div className="content">
      <PageHeader title="Registrar dependencias" subtitle="Administra las áreas, sedes y ambientes que aparecen en los formularios." />
      {mensaje && <p role="status" className="adm-muted">{mensaje}</p>}
      {cargando ? <p className="adm-muted">Cargando dependencias...</p> : (
        <div className="grid grid-3">
          <section className="card">
            <h2 className="card-title">Áreas</h2>
            <form className="adm-form" onSubmit={(e) => { e.preventDefault(); guardar(`${API}/areas`, { nombre: area }).then((ok) => ok && setArea("")); }}>
              <Field label="Nombre del área"><input value={area} maxLength={100} onChange={(e) => setArea(e.target.value)} required /></Field>
              <button className="btn adm-btn-primary" type="submit">Registrar área</button>
            </form>
            <div className="adm-dependencias-list">
              {datos.areas.map((item) => <div className="adm-dependencia" key={item.id_area}><span>{item.nom_area}</span><button className="btn btn-ghost btn-sm" onClick={() => eliminar("areas", item.id_area, item.nom_area)}>Eliminar</button></div>)}
            </div>
          </section>

          <section className="card">
            <h2 className="card-title">Sedes</h2>
            <form className="adm-form" onSubmit={(e) => { e.preventDefault(); guardar(`${API}/sedes`, sede).then((ok) => ok && setSede({ nombre: "", direccion: "", id_ciudad: "" })); }}>
              <Field label="Nombre de la sede"><input value={sede.nombre} maxLength={100} onChange={(e) => setSede({ ...sede, nombre: e.target.value })} required /></Field>
              <Field label="Dirección"><input value={sede.direccion} maxLength={50} onChange={(e) => setSede({ ...sede, direccion: e.target.value })} required /></Field>
              <Field label="Ciudad"><select value={sede.id_ciudad} onChange={(e) => setSede({ ...sede, id_ciudad: e.target.value })} required><option value="">Selecciona...</option>{datos.ciudades.map((item) => <option key={item.id_ciudad} value={item.id_ciudad}>{item.nombre_ciudad}</option>)}</select></Field>
              <button className="btn adm-btn-primary" type="submit">Registrar sede</button>
            </form>
            <div className="adm-dependencias-list">
              {datos.sedes.map((item) => <div className="adm-dependencia" key={item.id_sede}><span>{item.nombre_sede}<small>{item.direccion}</small></span><button className="btn btn-ghost btn-sm" onClick={() => eliminar("sedes", item.id_sede, item.nombre_sede)}>Eliminar</button></div>)}
            </div>
          </section>

          <section className="card">
            <h2 className="card-title">Ambientes</h2>
            <form className="adm-form" onSubmit={(e) => { e.preventDefault(); guardar(`${API}/ambientes`, ambiente).then((ok) => ok && setAmbiente({ id: "", nombre: "", id_sede: "" })); }}>
              <Field label="Código"><input value={ambiente.id} maxLength={20} onChange={(e) => setAmbiente({ ...ambiente, id: e.target.value })} required /></Field>
              <Field label="Nombre"><input value={ambiente.nombre} onChange={(e) => setAmbiente({ ...ambiente, nombre: e.target.value })} required /></Field>
              <Field label="Sede"><select value={ambiente.id_sede} onChange={(e) => setAmbiente({ ...ambiente, id_sede: e.target.value })} required><option value="">Selecciona...</option>{datos.sedes.map((item) => <option key={item.id_sede} value={item.id_sede}>{item.nombre_sede}</option>)}</select></Field>
              <button className="btn adm-btn-primary" type="submit">Registrar ambiente</button>
            </form>
            <div className="adm-dependencias-list">
              {datos.ambientes.map((item) => <div className="adm-dependencia" key={item.id_ambiente}><span>{item.nombre_ambiente}<small>{item.nombre_sede}</small></span><button className="btn btn-ghost btn-sm" onClick={() => eliminar("ambientes", item.id_ambiente, item.nombre_ambiente)}>Eliminar</button></div>)}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
