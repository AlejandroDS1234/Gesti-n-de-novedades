import { PageHeader } from "../components";
import Carga_aprendices from "../../assets/components/user_add";

const MAX_MB = 5;

export default function CargaUsuarios({ go }) {
  return (
    <>
      <PageHeader
        title="Carga masiva de aprendices"
        subtitle="El archivo se envía al backend y registra los aprendices en PostgreSQL."
        onBack={() => go("usuarios")}
      />

      <div className="grid grid-upload">
        <div className="card">
          <Carga_aprendices maxMb={MAX_MB} onCancelar={() => go("usuarios")} />
        </div>

        <aside className="card">
          <h2 className="card-title">Columnas obligatorias del Excel</h2>
          <p className="adm-muted adm-small">
            La primera fila debe usar estos nombres exactos:
          </p>
          <ul className="plain-list">
            <li><strong>identi_user</strong> — documento</li>
            <li><strong>tipo_id_user</strong> — tipo de documento</li>
            <li><strong>nombre1_user</strong></li>
            <li><strong>apellido1_user</strong></li>
            <li><strong>fecha_naci_user</strong></li>
            <li><strong>genero_user</strong></li>
            <li><strong>correo_user</strong></li>
            <li><strong>contrasena_user</strong> — contraseña inicial</li>
            <li><strong>id_ficha</strong></li>
          </ul>
          <p className="adm-muted adm-small">
            También puedes incluir <strong>nombre2_user</strong> y <strong>apellido2_user</strong>.
            La ruta carga aprendices; el backend guarda las contraseñas como hashes.
          </p>
        </aside>
      </div>
    </>
  );
}
