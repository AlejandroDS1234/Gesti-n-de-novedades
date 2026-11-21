import { useState,useRef } from "react";

function Carga_aprendices() {
    const [aprendices, setAprendices] = useState<File | null>(null);
    const arrastre_archivo = useRef<HTMLInputElement | null>(null);

    async function enviarDatos() {
        if (!aprendices) {
            console.error("No se ha seleccionado ningún archivo");
            return;
        }
        const datos_aprendices = new FormData();
        datos_aprendices.append("aprendices", aprendices);
        try {
            const respuesta = await fetch("http://localhost:8200/carga_aprendices", {
                method: "POST",
                body: datos_aprendices
            });
            if (!respuesta.ok) {
                throw new Error("Error al cargar los aprendices");
            }
            const respuestaJson = await respuesta.json();
            console.log("Respuesta del backend:", respuestaJson);
        } catch (error) {
            console.error("Error al enviar los datos:", error);
        }
    }

    return (
        <div className="carga_aprendices">
            <div className="soltar_exel" 
            onDragOver={(e) => e.preventDefault()} 
            onDrop={(e) => {
                e.preventDefault();
                const archivo = e.dataTransfer.files?.[0];
                if (archivo) {
                    setAprendices(archivo);
                }
            }} onClick={() => arrastre_archivo.current?.click()}>
                <input
                    type="file"
                    accept=".xlsx, .xls"
                    onClick={(e) => e.stopPropagation()}
                    onChange={(e) => setAprendices(e.target.files?.[0] || null)}
                    ref={arrastre_archivo}
                />
                <p>Arrastra y suelta el archivo de Excel aquí, o haz clic para seleccionar un archivo</p>
            </div>
            <button onClick={enviarDatos} disabled={!aprendices}>
                Cargar aprendices
            </button>
        </div>
    );
}
export default Carga_aprendices;