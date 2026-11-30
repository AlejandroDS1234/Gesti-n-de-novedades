import { useEffect, useState } from "react";
import { getUsuario, saveUsuario } from "../api";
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
};

function validar(f) {
  const e = {};
  if (!f.nombres.trim()) e.nombres = "Escribe los nombres.";
  if (!f.apellidos.trim()) e.apellidos = "Escribe los apellidos.";
  if (!f.documento.trim()) e.documento = "Escribe el número de documento.";
  else if (!/^\d{5,12}$/.test(f.documento.trim())) e.documento = "Usa solo números, entre 5 y 12 dígitos.";
  if (!f.correo.trim()) e.correo = "Escribe el correo.";
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.correo.trim())) e.correo = "El correo no tiene un formato válido.";
  if (f.telefono.trim() && !/^\d{7,10}$/.test(f.telefono.trim())) e.telefono = "Usa solo números, entre 7 y 10 dígitos.";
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

  const cambia = (campo) => (e) => {
    setForm((f) => ({ ...f, [campo]: e.target.value }));
    if (errores[campo]) setErrores((er) => ({ ...er, [campo]: undefined }));
  };

  const enviar = async (e) => {
    e.preventDefault();
    const nuevos = validar(form);
    setErrores(nuevos);
    if (Object.keys(nuevos).length) return;
    setGuardando(true);
    setErrorGeneral("");
    try {
      const datos = { ...form, ficha: form.rol === "aprendiz" ? form.ficha.trim() : "" };
      const guardado = await saveUsuario(editando ? { ...datos, id: Number(id) } : datos);
      go("detalle", { id: guardado.id });
    } catch (err) {
      setErrorGeneral(err.message || "No pudimos guardar el usuario. Inténtalo de nuevo.");
      setGuardando(false);
    }
  };

  if (cargando) return <p className="adm-muted">Cargando usuario…</p>;

  return (
    <>
      <PageHeader
        title={editando ? "Editar usuario" : "Nuevo usuario"}
        subtitle={editando ? "Modifica la información del usuario." : "Registra un usuario en el sistema."}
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
          <Field label="Teléfono (opcional)" error={errores.telefono} htmlFor="telefono">
            <input id="telefono" inputMode="tel" value={form.telefono} onChange={cambia("telefono")} autoComplete="off" />
          </Field>

          <Field label="Rol" htmlFor="rol">
            <select id="rol" value={form.rol} onChange={cambia("rol")}>
              <option value="aprendiz">Aprendiz</option>
              <option value="instructor">Instructor</option>
              <option value="coordinador">Coordinador</option>
            </select>
          </Field>
          {form.rol === "aprendiz" && (
            <Field label="Ficha" error={errores.ficha} htmlFor="ficha">
              <input id="ficha" inputMode="numeric" value={form.ficha} onChange={cambia("ficha")} autoComplete="off" />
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
          <button type="submit" className="btn adm-btn-primary" disabled={guardando}>
            {guardando ? "Guardando…" : editando ? "Guardar cambios" : "Crear usuario"}
          </button>
        </div>
      </form>
    </>
  );
}
