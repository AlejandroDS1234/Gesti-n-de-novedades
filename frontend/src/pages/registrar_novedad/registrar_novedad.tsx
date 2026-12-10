import "../../css/inicio.css";
import SelectorFormularioNovedad from "./formularios/SelectorFormularioNovedad";

export default function NuevaNovedad() {
  return (
    <section className="panel">
      <div className="panel-head">
        <div>
          <h3>Registrar novedad</h3>
          <p className="muted">Describe la situación con información clara y precisa.</p>
        </div>
        <span className="required-note"><i /> Campos obligatorios</span>
      </div>

      <SelectorFormularioNovedad />
    </section>
  );
}
