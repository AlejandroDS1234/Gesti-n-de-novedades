import { useEffect, useState } from "react";
import { getUsuario, listFichas, registrarAprendiz, saveUsuario } from "../api";
import { Field, Icon, PageHeader } from "../components";

const VACIO = {
  tipoDoc: "CC",
  documento: "",
  nombres: "",
  apellidos: "",
  correo: "",
  telefono: "",
  rol: "aprendiz",
  ficha: "",
  fechaNacimiento: "",
  genero: "",
};

function validar(f, nuevoAprendiz = false) {
  const e = {};
  if (!f.nombres.trim()) e.nombres = "Escribe los nombres.";
  if (!f.apellidos.trim()) e.apellidos = "Escribe los apellidos.";
  if (!f.documento.trim()) e.documento = "Escribe el número de documento.";
  else if (!/^\d{5,12}$/.test(f.documento.trim())) e.documento = "Usa solo números, entre 5 y 12 dígitos.";
  if (!f.correo.trim()) e.correo = "Escribe el correo.";
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.correo.trim())) e.correo = "El correo no tiene un formato válido.";
  if (f.telefono.trim() && !/^\d{7,10}$/.test(f.telefono.trim())) e.telefono = "Usa solo números, entre 7 y 10 dígitos.";
  if (nuevoAprendiz && !f.fechaNacimiento) e.fechaNacimiento = "Selecciona la fecha de nacimiento.";
  if (nuevoAprendiz && !f.genero) e.genero = "Selecciona el género.";
  if (f.rol === "aprendiz" && !f.ficha.trim()) e.ficha = "Los aprendices necesitan una ficha.";
  return e;
}

export default function FormularioUsuario({ go, id }) {
  const editando = Boolean(id);
  const [form, setForm] = useState(VACIO);
  const [errores, setErrores] = useState({});
  const [cargando, setCargando] = useState(editando);
  const [guardando, setGuardando] = useState(false);
  const [errorGeneral, setErrorGeneral] = useState("");
  const [fichas, setFichas] = useState([]);

  useEffect(() => {
    if (!editando) return;
    let vivo = true;
    getUsuario(id)
      .then((u) => vivo && setForm({ ...VACIO, ...u }))
      .catch((e) => vivo && setErrorGeneral(e.message))
      .finally(() => vivo && setCargando(false));
    return () => {
      vivo = false;
    };
  }, [id, editando]);

  useEffect(() => {
    if (editando) return;
    listFichas().then(setFichas).catch((e) => setErrorGeneral(e.message));
  }, [editando]);

  const cambia = (campo) => (e) => {
    setForm((f) => ({ ...f, [campo]: e.target.value }));
    if (errores[campo]) setErrores((er) => ({ ...er, [campo]: undefined }));
  };

  const enviar = async (e) => {
    e.preventDefault();
    const nuevos = validar(form, !editando);
    setErrores(nuevos);
    if (Object.keys(nuevos).length) return;
    setGuardando(true);
    setErrorGeneral("");
    try {
      if (!editando) {
        const respuesta = await registrarAprendiz(form);
        go("detalle", { id: respuesta.data.identi_user });
      } else {
        const datos = { ...form, ficha: form.rol === "aprendiz" ? form.ficha.trim() : "" };
        const guardado = await saveUsuario({ ...datos, id: Number(id) });
        go("detalle", { id: guardado.id });
      }
    } catch (err) {
      setErrorGeneral(err.message || "No pudimos guardar el usuario. Inténtalo de nuevo.");
      setGuardando(false);
    }
  };

  if (cargando) return <p className="adm-muted">Cargando usuario…</p>;

  return (
    <>
      <PageHeader
        title={editando ? "Editar usuario" : "Registrar aprendiz"}
        subtitle={editando ? "Modifica la información del usuario." : "Registra un aprendiz en la base de datos. La contraseña inicial será sena001."}
        onBack={() => (editando ? go("detalle", { id }) : go("usuarios"))}
      />

      <form className="card form" onSubmit={enviar} noValidate>
        <div className="adm-form-grid">
          <Field label="Nombres" error={errores.nombres} htmlFor="nombres">
            <input id="nombres" value={form.nombres} onChange={cambia("nombres")} autoComplete="off" />
          </Field>
          <Field label="Apellidos" error={errores.apellidos} htmlFor="apellidos">
            <input id="apellidos" value={form.apellidos} onChange={cambia("apellidos")} autoComplete="off" />
          </Field>

          <Field label="Tipo de documento" htmlFor="tipoDoc">
            <select id="tipoDoc" value={form.tipoDoc} onChange={cambia("tipoDoc")}>
              <option value="CC">Cédula de ciudadanía</option>
              <option value="TI">Tarjeta de identidad</option>
              <option value="CE">Cédula de extranjería</option>
            </select>
          </Field>
          <Field label="Número de documento" error={errores.documento} htmlFor="documento">
            <input id="documento" inputMode="numeric" value={form.documento} onChange={cambia("documento")} autoComplete="off" />
          </Field>

          <Field label="Correo" error={errores.correo} htmlFor="correo">
            <input id="correo" type="email" value={form.correo} onChange={cambia("correo")} autoComplete="off" />
          </Field>
          {editando && <Field label="Teléfono (opcional)" error={errores.telefono} htmlFor="telefono">
            <input id="telefono" inputMode="tel" value={form.telefono} onChange={cambia("telefono")} autoComplete="off" />
          </Field>}

          {editando && <Field label="Rol" htmlFor="rol">
            <select id="rol" value={form.rol} onChange={cambia("rol")}>
              <option value="aprendiz">Aprendiz</option>
              <option value="instructor">Instructor</option>
              <option value="coordinador">Coordinador</option>
            </select>
          </Field>}
          {!editando && <>
            <Field label="Fecha de nacimiento" error={errores.fechaNacimiento} htmlFor="fechaNacimiento">
              <input id="fechaNacimiento" type="date" value={form.fechaNacimiento} onChange={cambia("fechaNacimiento")} required />
            </Field>
            <Field label="Género" error={errores.genero} htmlFor="genero">
              <select id="genero" value={form.genero} onChange={cambia("genero")} required>
                <option value="">Selecciona género...</option>
                <option value="masculino">Masculino</option>
                <option value="femenino">Femenino</option>
                <option value="otro">Otro</option>
              </select>
            </Field>
          </>}
          {(editando ? form.rol === "aprendiz" : true) && (
            <Field label="Ficha" error={errores.ficha} htmlFor="ficha">
              {editando ? <input id="ficha" inputMode="numeric" value={form.ficha} onChange={cambia("ficha")} autoComplete="off" /> : (
                <select id="ficha" value={form.ficha} onChange={cambia("ficha")} required>
                  <option value="">Selecciona una ficha...</option>
                  {fichas.map((ficha) => <option key={ficha.id_ficha} value={ficha.id_ficha}>{ficha.id_ficha} · {ficha.nom_programa}</option>)}
                </select>
              )}
            </Field>
          )}
        </div>

        {errorGeneral && (
          <p className="alert" role="alert">
            <Icon name="alert" size={18} /> {errorGeneral}
          </p>
        )}

        <div className="adm-form-actions">
          <button type="button" className="btn btn-ghost" onClick={() => (editando ? go("detalle", { id }) : go("usuarios"))} disabled={guardando}>
            Cancelar
          </button>
          <button type="submit" className="btn adm-btn-primary" disabled={guardando || (!editando && fichas.length === 0)}>
            {guardando ? "Guardando…" : editando ? "Guardar cambios" : "Registrar aprendiz"}
          </button>
        </div>
      </form>
    </>
  );
}
