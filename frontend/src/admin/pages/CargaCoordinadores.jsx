import { PageHeader } from "../components";
import Carga_coordinadores from "../../assets/components/user_add_coordinadores";

const MAX_MB = 5;

export default function CargaCoordinadores({ onCancelar }) {
  return (
    <>
      <PageHeader
        title="Carga masiva de coordinadores"
        subtitle="Carga coordinadores desde Excel. Los administradores se registran manualmente."
        onBack={onCancelar}
      />
      <div className="grid grid-upload">
        <div className="card">
          <Carga_coordinadores maxMb={MAX_MB} onCancelar={onCancelar} />
        </div>
        <aside className="card">
          <h2 className="card-title">Columnas obligatorias</h2>
          <p className="adm-muted adm-small">Descarga la plantilla para ver los nombres y las instrucciones. El área debe existir y usas su código numérico.</p>
        </aside>
      </div>
    </>
  );
}
