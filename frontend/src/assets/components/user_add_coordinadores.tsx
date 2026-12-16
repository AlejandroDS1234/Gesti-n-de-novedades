import { useRef, useState, type ChangeEvent, type DragEvent } from "react";
import { Icon } from "../../admin/components";
import { descargarPlantillaExcel } from "../../admin/plantillasExcel";

interface CargaCoordinadoresProps {
    maxMb: number;
    onCancelar: () => void;
}

const tamano = (bytes: number) =>
    bytes < 1024 * 1024
        ? `${Math.round(bytes / 1024)} KB`
        : `${(bytes / 1024 / 1024).toFixed(1)} MB`;

export default function Carga_coordinadores({ maxMb, onCancelar }: CargaCoordinadoresProps) {
    const inputRef = useRef<HTMLInputElement | null>(null);
    const [archivo, setArchivo] = useState<File | null>(null);
    const [arrastrando, setArrastrando] = useState(false);
    const [cargando, setCargando] = useState(false);
    const [error, setError] = useState("");
    const [mensaje, setMensaje] = useState("");

    function elegirArchivo(seleccionado: File | null) {
        setError("");
        setMensaje("");
        if (!seleccionado) {
            setArchivo(null);
            return;
        }

        if (!/\.(xlsx|xls)$/i.test(seleccionado.name)) {
            setArchivo(null);
            setError("El archivo debe ser de Excel (.xlsx o .xls).");
            return;
        }
        if (seleccionado.size > maxMb * 1024 * 1024) {
            setArchivo(null);
            setError(`El archivo supera los ${maxMb} MB.`);
            return;
        }
        setArchivo(seleccionado);
    }

    function seleccionar(e: ChangeEvent<HTMLInputElement>) {
        elegirArchivo(e.target.files?.[0] ?? null);
        // Permite volver a elegir el mismo archivo después de quitarlo.
        e.target.value = "";
    }

    function soltar(e: DragEvent<HTMLDivElement>) {
        e.preventDefault();
        setArrastrando(false);
        elegirArchivo(e.dataTransfer.files?.[0] ?? null);
    }

    async function enviarDatos() {
        if (!archivo || cargando) return;

        setCargando(true);
        setError("");
        setMensaje("");
        const datos = new FormData();
        datos.append("coordinadores", archivo);

        try {
            const respuesta = await fetch("/api/admin/cargas/coordinadores", {
                credentials: "include",
                method: "POST",
                body: datos,
            });
            const resultado = await respuesta.json().catch(() => null);

            if (!respuesta.ok || resultado?.success === false) {
                throw new Error(
                    resultado?.message || "No se pudo cargar el archivo de coordinadores."
                );
            }

            setMensaje(
                resultado?.data?.mensaje ||
                    resultado?.message ||
                    "Coordinadores cargados correctamente."
            );
            setArchivo(null);
        } catch (e) {
            setError(
                e instanceof Error
                    ? e.message
                    : "No se pudo conectar con el servidor. Inténtalo de nuevo."
            );
        } finally {
            setCargando(false);
        }
    }

    return (
        <>
            <div
                className={`dropzone ${arrastrando ? "is-over" : ""}`}
                onDragOver={(e) => {
                    e.preventDefault();
                    setArrastrando(true);
                }}
                onDragLeave={() => setArrastrando(false)}
                onDrop={soltar}
            >
                <Icon name="upload" size={32} />
                <p><strong>Arrastra aquí el Excel</strong></p>
                <p className="adm-muted adm-small">o</p>
                <button
                    type="button"
                    className="btn btn-ghost"
                    onClick={() => inputRef.current?.click()}
                    disabled={cargando}
                >
                    Seleccionar archivo
                </button>
                <input
                    ref={inputRef}
                    type="file"
                    accept=".xlsx,.xls"
                    hidden
                    onChange={seleccionar}
                    disabled={cargando}
                    aria-label="Seleccionar archivo de Excel"
                />
                <p className="adm-muted adm-small">Formatos .xlsx o .xls, hasta {maxMb} MB.</p>
            </div>

            {archivo && (
                <div className="file-chip">
                    <Icon name="file" />
                    <div>
                        <strong>{archivo.name}</strong>
                        <span className="adm-muted adm-small"> {tamano(archivo.size)}</span>
                    </div>
                    <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={() => elegirArchivo(null)}
                        disabled={cargando}
                    >
                        Quitar
                    </button>
                </div>
            )}

            {error && (
                <p className="alert" role="alert">
                    <Icon name="alert" size={18} /> {error}
                </p>
            )}
            {mensaje && <p className="adm-muted" role="status">{mensaje}</p>}

            <div className="adm-form-actions">
                <button
                    type="button"
                    className="btn btn-ghost"
                    onClick={onCancelar}
                    disabled={cargando}
                >
                    Cancelar
                </button>
                <button
                    type="button"
                    className="btn btn-ghost"
                    onClick={() => descargarPlantillaExcel("coordinadores")}
                    disabled={cargando}
                >
                    Descargar plantilla
                </button>
                <button
                    type="button"
                    className="btn adm-btn-primary"
                    onClick={enviarDatos}
                    disabled={!archivo || cargando}
                >
                    {cargando ? "Cargando…" : "Cargar coordinadores"}
                </button>
            </div>
        </>
    );
}
