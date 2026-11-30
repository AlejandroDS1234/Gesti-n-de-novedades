import { useRef, useState } from "react";
import { cargarUsuarios } from "../api";
import { Icon, PageHeader } from "../components";

const MAX_MB = 5;
const EXTENSIONES = [".xlsx", ".xls"];

const tamano = (bytes) => (bytes < 1024 * 1024 ? `${Math.round(bytes / 1024)} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`);

export default function CargaUsuarios({ go }) {
  const inputRef = useRef(null);
  const [archivo, setArchivo] = useState(null);
  const [arrastrando, setArrastrando] = useState(false);
  const [error, setError] = useState("");
  const [cargando, setCargando] = useState(false);

  const elegir = (file) => {
    setError("");
    if (!file) return;
    const ok = EXTENSIONES.some((ext) => file.name.toLowerCase().endsWith(ext));
    if (!ok) return setError("El archivo debe ser de Excel (.xlsx o .xls).");
    if (file.size > MAX_MB * 1024 * 1024) return setError(`El archivo supera los ${MAX_MB} MB.`);
    setArchivo(file);
  };

  const enviar = async () => {
    setCargando(true);
    setError("");
    try {
      const resultado = await cargarUsuarios(archivo);
      go("resultado", { resultado });
    } catch (e) {
      setError(e.message || "No pudimos cargar el archivo. Inténtalo de nuevo.");
      setCargando(false);
    }
  };

  return (
    <>
      <PageHeader
        title="Cargar usuarios"
        subtitle="Sube un archivo de Excel para registrar varios usuarios a la vez."
        onBack={() => go("usuarios")}
      />

      <div className="grid grid-upload">
        <div className="card">
          <div
            className={`dropzone ${arrastrando ? "is-over" : ""}`}
            onDragOver={(e) => { e.preventDefault(); setArrastrando(true); }}
            onDragLeave={() => setArrastrando(false)}
            onDrop={(e) => { e.preventDefault(); setArrastrando(false); elegir(e.dataTransfer.files[0]); }}
          >
            <Icon name="upload" size={32} />
            <p><strong>Arrastra aquí tu archivo de Excel</strong></p>
            <p className="adm-muted adm-small">o</p>
            <button className="btn btn-ghost" onClick={() => inputRef.current.click()} disabled={cargando}>
              Seleccionar archivo
            </button>
            <input
              ref={inputRef}
              type="file"
              accept=".xlsx,.xls"
              hidden
              onChange={(e) => elegir(e.target.files[0])}
            />
            <p className="adm-muted adm-small">Formatos .xlsx o .xls, hasta {MAX_MB} MB.</p>
          </div>

          {archivo && (
            <div className="file-chip">
              <Icon name="file" />
              <div>
                <strong>{archivo.name}</strong>
                <span className="adm-muted adm-small"> {tamano(archivo.size)}</span>
              </div>
              <button className="btn btn-ghost btn-sm" onClick={() => setArchivo(null)} disabled={cargando}>
                Quitar
              </button>
            </div>
          )}

          {error && (
            <p className="alert" role="alert">
              <Icon name="alert" size={18} /> {error}
            </p>
          )}

          <div className="adm-form-actions">
            <button className="btn btn-ghost" onClick={() => go("usuarios")} disabled={cargando}>
              Cancelar
            </button>
            <button className="btn adm-btn-primary" onClick={enviar} disabled={!archivo || cargando}>
              {cargando ? "Cargando…" : "Cargar usuarios"}
            </button>
          </div>
        </div>

        <aside className="card">
          <h2 className="card-title">Columnas que debe tener el archivo</h2>
          <p className="adm-muted adm-small">La primera fila debe ser el encabezado, con estos nombres:</p>
          <ul className="plain-list">
            <li><strong>tipo_documento</strong> (CC, TI, CE)</li>
            <li><strong>documento</strong></li>
            <li><strong>nombres</strong></li>
            <li><strong>apellidos</strong></li>
            <li><strong>correo</strong></li>
            <li><strong>rol</strong> (aprendiz, instructor o coordinador)</li>
            <li><strong>ficha</strong> (solo para aprendices)</li>
          </ul>
          <p className="adm-muted adm-small">
            Las filas con errores no se cargan; al terminar verás cuáles fueron y por qué.
          </p>
        </aside>
      </div>
    </>
  );
}
