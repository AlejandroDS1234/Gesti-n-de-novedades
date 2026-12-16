import { useEffect, useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { descargarPlantillaExcel } from "../plantillasExcel";
import "../../css/inicio.css";

const API = "/api/admin/instructores";
const nuevoInstructor = {
  documento: "", tipoIdentificacion: "CC", nombre: "", nombre2: "",
  apellido: "", apellido2: "", fechanacimiento: "", genero: "",
  correo: "", contrasena: "", tipo_vinculacion: "", id_area: "", id_coordinador: "",
};

type Instructor = {
  identi_user: string;
  nombre1_user: string;
  apellido1_user: string;
  tipo_vinculacion: string;
  id_area: number | null;
  nom_area: string | null;
  id_coordinador: string | null;
  nombre_coordinador: string | null;
};
type Asignacion = {
  identi_user: string;
  id_ficha: string;
  nom_programa: string;
  id_competencia: string;
  nom_competencia: string;
};
type Area = { id_area: number; nom_area: string };
type Ficha = { id_ficha: string; nom_programa: string };
type Competencia = { id_competencia: string; nom_competencia: string };
type Coordinador = { identi_user: string; nombre: string };
type Catalogo = {
  instructores: Instructor[];
  asignaciones: Asignacion[];
  areas: Area[];
  fichas: Ficha[];
  competencias: Competencia[];
  coordinadores: Coordinador[];
};

export default function InstructoresAdmin() {
  const navigate = useNavigate();
  const [catalogo, setCatalogo] = useState<Catalogo>({ instructores: [], asignaciones: [], areas: [], fichas: [], competencias: [], coordinadores: [] });
  const [formulario, setFormulario] = useState(nuevoInstructor);
  const [asignacion, setAsignacion] = useState({ identi_user: "", id_ficha: "", competencias: [] as string[] });
  const [coordinadorEdicion, setCoordinadorEdicion] = useState<Record<string, string>>({});
  const [mensaje, setMensaje] = useState("");
  const [error, setError] = useState("");
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);

  async function cargar() {
    try {
      const respuesta = await fetch(API, { credentials: "include" });
      const cuerpo = await respuesta.json();
      if (!respuesta.ok || !cuerpo.success) throw new Error(cuerpo.message || "No se pudieron cargar los instructores");
      setCatalogo(cuerpo.data);
      setAsignacion((actual) => ({ ...actual, identi_user: actual.identi_user || cuerpo.data.instructores[0]?.identi_user || "" }));
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudieron cargar los datos");
    } finally {
      setCargando(false);
    }
  }

  useEffect(() => {
    let vigente = true;
    async function cargarInicial() {
      try {
        const respuesta = await fetch(API, { credentials: "include" });
        const cuerpo = await respuesta.json();
        if (!respuesta.ok || !cuerpo.success) throw new Error(cuerpo.message || "No se pudieron cargar los instructores");
        if (!vigente) return;
        setCatalogo(cuerpo.data);
        setAsignacion((actual) => ({ ...actual, identi_user: actual.identi_user || cuerpo.data.instructores[0]?.identi_user || "" }));
      } catch (e) {
        if (vigente) setError(e instanceof Error ? e.message : "No se pudieron cargar los datos");
      } finally {
        if (vigente) setCargando(false);
      }
    }
    void cargarInicial();
    return () => { vigente = false; };
  }, []);

  async function enviar(url: string, datos: unknown) {
    setGuardando(true);
    setError("");
    setMensaje("");
    try {
      const respuesta = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(datos),
        credentials: "include",
      });
      const cuerpo = await respuesta.json();
      if (!respuesta.ok || !cuerpo.success) throw new Error(cuerpo.message || "No se pudo guardar la información");
      setMensaje(cuerpo.message);
      await cargar();
      return true;
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo guardar la información");
      return false;
    } finally {
      setGuardando(false);
    }
  }

  async function registrar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (await enviar(API, formulario)) setFormulario(nuevoInstructor);
  }

  async function asignar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (await enviar(`${API}/asignar`, asignacion)) {
      setAsignacion((actual) => ({ ...actual, id_ficha: "", competencias: [] }));
    }
  }

  async function reasignarCoordinador(identi_user: string) {
    const id_coordinador = coordinadorEdicion[identi_user];
    if (!id_coordinador) return;
    await enviar(`${API}/coordinador`, { identi_user, id_coordinador });
  }

  const porInstructor = catalogo.asignaciones.reduce<Record<string, Asignacion[]>>((grupos, item) => {
    (grupos[item.identi_user] ||= []).push(item);
    return grupos;
  }, {});

  return (
    <section className="panel">
      <div className="panel-head"><div><h3>Gestión de instructores</h3><p className="muted">Registra instructores, asígnales un coordinador y un área, y vincúlalos con sus fichas y competencias.</p></div><div className="form-actions"><button className="btn-primary" type="button" onClick={() => navigate("/administrador/instructores/carga")}>Cargar instructores desde Excel</button><button className="btn-primary" type="button" onClick={() => descargarPlantillaExcel("instructores")}>Descargar plantilla</button></div></div>
      {mensaje && <p className="success-message" role="status">{mensaje}</p>}
      {error && <p className="error-message" role="alert">{error}</p>}
      {cargando ? <p className="muted">Cargando instructores...</p> : (
        <div className="coordinador-instructores">
          <section className="panel">
            <h3>Registrar instructor</h3>
            <p className="muted">Selecciona el coordinador responsable y el área del instructor.</p>
            <form className="form-grid" onSubmit={registrar}>
              <label className="field">Documento<input value={formulario.documento} maxLength={20} onChange={(e) => setFormulario({ ...formulario, documento: e.target.value })} required /></label>
              <label className="field">Tipo de identificación<select value={formulario.tipoIdentificacion} onChange={(e) => setFormulario({ ...formulario, tipoIdentificacion: e.target.value })} required><option value="CC">Cédula de ciudadanía</option><option value="TI">Tarjeta de identidad</option><option value="CE">Cédula de extranjería</option><option value="PEP">PEP</option><option value="PPT">PPT</option></select></label>
              <label className="field">Primer nombre<input value={formulario.nombre} maxLength={30} onChange={(e) => setFormulario({ ...formulario, nombre: e.target.value })} required /></label>
              <label className="field">Segundo nombre<input value={formulario.nombre2} maxLength={30} onChange={(e) => setFormulario({ ...formulario, nombre2: e.target.value })} /></label>
              <label className="field">Primer apellido<input value={formulario.apellido} maxLength={30} onChange={(e) => setFormulario({ ...formulario, apellido: e.target.value })} required /></label>
              <label className="field">Segundo apellido<input value={formulario.apellido2} maxLength={30} onChange={(e) => setFormulario({ ...formulario, apellido2: e.target.value })} /></label>
              <label className="field">Fecha de nacimiento<input type="date" value={formulario.fechanacimiento} onChange={(e) => setFormulario({ ...formulario, fechanacimiento: e.target.value })} required /></label>
              <label className="field">Género<select value={formulario.genero} onChange={(e) => setFormulario({ ...formulario, genero: e.target.value })} required><option value="">Seleccionar género...</option><option value="masculino">Masculino</option><option value="femenino">Femenino</option><option value="otro">Otro</option></select></label>
              <label className="field">Correo electrónico<input type="email" value={formulario.correo} maxLength={200} onChange={(e) => setFormulario({ ...formulario, correo: e.target.value })} required /></label>
              <label className="field">Tipo de vinculación<select value={formulario.tipo_vinculacion} onChange={(e) => setFormulario({ ...formulario, tipo_vinculacion: e.target.value })} required><option value="">Seleccionar vinculación...</option><option value="Planta">Planta</option><option value="Contratista">Contratista</option></select></label>
              <label className="field">Contraseña inicial<input type="password" value={formulario.contrasena} minLength={8} onChange={(e) => setFormulario({ ...formulario, contrasena: e.target.value })} required /></label>
              <label className="field">Coordinador<select value={formulario.id_coordinador} onChange={(e) => setFormulario({ ...formulario, id_coordinador: e.target.value })} required><option value="">Seleccionar coordinador...</option>{catalogo.coordinadores.map((coordinador) => <option key={coordinador.identi_user} value={coordinador.identi_user}>{coordinador.nombre} · {coordinador.identi_user}</option>)}</select></label>
              <label className="field">Área del instructor<select value={formulario.id_area} onChange={(e) => setFormulario({ ...formulario, id_area: e.target.value })} required><option value="">Seleccionar área...</option>{catalogo.areas.map((area) => <option key={area.id_area} value={area.id_area}>{area.nom_area}</option>)}</select></label>
              <div className="form-actions"><button className="btn-primary" type="submit" disabled={guardando}>{guardando ? "Guardando..." : "Registrar instructor"}</button></div>
            </form>
          </section>

          <section className="panel">
            <h3>Asignar ficha y competencias</h3>
            {catalogo.instructores.length === 0 ? <p className="muted">Primero registra un instructor para asignarle fichas.</p> : (
              <form className="form-grid" onSubmit={asignar}>
                <label className="field">Instructor<select value={asignacion.identi_user} onChange={(e) => setAsignacion({ ...asignacion, identi_user: e.target.value })} required>{catalogo.instructores.map((item) => <option key={item.identi_user} value={item.identi_user}>{item.nombre1_user} {item.apellido1_user} · {item.identi_user}</option>)}</select></label>
                <label className="field">Ficha<select value={asignacion.id_ficha} onChange={(e) => setAsignacion({ ...asignacion, id_ficha: e.target.value, competencias: [] })} required><option value="">Seleccionar ficha...</option>{catalogo.fichas.map((ficha) => <option key={ficha.id_ficha} value={ficha.id_ficha}>{ficha.id_ficha} · {ficha.nom_programa}</option>)}</select></label>
                <fieldset className="field field-wide"><legend>Competencias de esta ficha</legend><div className="field-checklist-scroll">{catalogo.competencias.map((competencia) => <label className="field-checklist-option" key={competencia.id_competencia}><input type="checkbox" checked={asignacion.competencias.includes(competencia.id_competencia)} onChange={() => setAsignacion({ ...asignacion, competencias: asignacion.competencias.includes(competencia.id_competencia) ? asignacion.competencias.filter((id) => id !== competencia.id_competencia) : [...asignacion.competencias, competencia.id_competencia] })} /><span>{competencia.nom_competencia}</span></label>)}</div></fieldset>
                <div className="form-actions"><button className="btn-primary" type="submit" disabled={guardando || !asignacion.id_ficha || !asignacion.competencias.length}>{guardando ? "Guardando..." : "Guardar asignación"}</button></div>
              </form>
            )}
          </section>

          <section className="panel">
            <h3>Instructores</h3>
            {catalogo.instructores.length === 0 ? <p className="muted">No hay instructores registrados.</p> : (
              <div className="table-wrap"><table className="notice-table"><thead><tr><th>Instructor</th><th>Área</th><th>Coordinador</th><th>Vinculación</th><th>Fichas y competencias</th><th>Reasignar coordinador</th></tr></thead><tbody>
                {catalogo.instructores.map((item) => <tr key={item.identi_user}><td>{item.nombre1_user} {item.apellido1_user} · {item.identi_user}</td><td>{item.nom_area || "Sin área"}</td><td>{item.nombre_coordinador || "Sin coordinador"}</td><td>{item.tipo_vinculacion}</td><td>{porInstructor[item.identi_user]?.map((ficha) => `${ficha.id_ficha} · ${ficha.nom_programa} — ${ficha.nom_competencia}`).join("; ") || "Sin asignaciones"}</td><td><select aria-label={`Coordinador de ${item.nombre1_user}`} value={coordinadorEdicion[item.identi_user] || item.id_coordinador || ""} onChange={(e) => setCoordinadorEdicion({ ...coordinadorEdicion, [item.identi_user]: e.target.value })}><option value="">Seleccionar...</option>{catalogo.coordinadores.map((coordinador) => <option key={coordinador.identi_user} value={coordinador.identi_user}>{coordinador.nombre}</option>)}</select><button className="btn-primary" type="button" disabled={guardando || !coordinadorEdicion[item.identi_user]} onClick={() => reasignarCoordinador(item.identi_user)}>Guardar</button></td></tr>)}
              </tbody></table></div>
            )}
          </section>
        </div>
      )}
    </section>
  );
}
