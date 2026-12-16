import { PageHeader } from "../components";
import Carga_instructores from "../../assets/components/user_add_instructores";

const MAX_MB = 5;

export default function CargaInstructores({ onCancelar }) {
  return (
    <>
      <PageHeader
        title="Carga masiva de instructores"
        subtitle="Registra instructores con su área, coordinador y tipo de vinculación."
        onBack={onCancelar}
      />
      <div className="grid grid-upload">
        <div className="card">
          <Carga_instructores maxMb={MAX_MB} onCancelar={onCancelar} />
        </div>
        <aside className="card">
          <h2 className="card-title">Columnas obligatorias</h2>
          <p className="adm-muted adm-small">Descarga la plantilla para ver los nombres y las instrucciones. El área y el coordinador deben existir en el sistema.</p>
        </aside>
      </div>
    </>
  );
}
