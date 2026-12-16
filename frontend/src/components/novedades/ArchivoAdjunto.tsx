export type SoporteNovedad = {
  nombre_original?: string;
  nombre_guardado?: string;
  nombre?: string;
  url?: string;
  tipo_mime?: string;
  tamano_bytes?: number;
};

export default function ArchivoAdjunto({ archivo, idNovedad }: { archivo: SoporteNovedad; idNovedad?: string }) {
  const nombre = archivo.nombre_original || archivo.nombre || archivo.nombre_guardado || "Archivo adjunto";
  const tamano = archivo.tamano_bytes ? `${(archivo.tamano_bytes / 1024 / 1024).toFixed(2)} MB` : "";
  const enlace = archivo.url || (idNovedad && archivo.nombre_guardado ? `/api/novedades/${encodeURIComponent(idNovedad)}/soportes/${encodeURIComponent(archivo.nombre_guardado)}` : undefined);

  return (
    <li className="reusable-file-item">
      {enlace ? (
        <a href={enlace} target="_blank" rel="noreferrer">{nombre}</a>
      ) : (
        <span>{nombre}</span>
      )}
      {tamano && <small>{tamano}</small>}
    </li>
  );
}
