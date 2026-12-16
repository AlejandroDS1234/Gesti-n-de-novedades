import { useMemo, useState } from "react";
import { useLocation, useSearchParams } from "react-router-dom";
import { useSesion } from "../../api/sesion";
import { useNovedadesUsuario } from "../../api/novedades";
import FiltrosNovedades from "../../components/novedades/FiltrosNovedades";
import PaginacionNovedades, {
  NOVEDADES_POR_PAGINA,
} from "../../components/novedades/PaginacionNovedades";
import TarjetaNovedad from "../../components/novedades/TarjetaNovedad";
import {
  categoriasDeNovedades,
  normalizarBusqueda,
  textoBuscableNovedad,
  tiposDeNovedades,
} from "../../utils/novedades";
import "../../css/inicio.css";

export default function MisNovedades() {
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const rutaBase = location.pathname.startsWith("/aprendiz")
    ? "/aprendiz"
    : "/instructor";
  const sesion = useSesion(["identi_user"]);
  const identiUser = String(sesion.data?.data?.identi_user ?? "");
  const consulta = useNovedadesUsuario(identiUser);
  const novedades = consulta.data ?? [];
  const [texto, setTexto] = useState("");
  const [tipo, setTipo] = useState("todos");
  const [categoria, setCategoria] = useState("todos");
  const valorFiltroRespuesta = searchParams.get("respuestas") ?? "todas";
  const filtroRespuesta = ["con-respuestas", "sin-respuestas", "nuevas"].includes(
    valorFiltroRespuesta,
  ) ? valorFiltroRespuesta : "todas";
  const [pagina, setPagina] = useState(1);
  const tipos = useMemo(() => tiposDeNovedades(novedades), [novedades]);
  const categorias = useMemo(
    () => categoriasDeNovedades(novedades, tipo),
    [novedades, tipo],
  );
  const filtradas = useMemo(() => {
    const consultaNormalizada = normalizarBusqueda(texto);
    return novedades.filter((novedad) => {
      if (tipo !== "todos" && novedad.tipo_nombre !== tipo) return false;
      if (categoria !== "todos" && novedad.categoria_nombre !== categoria) return false;
      if (consultaNormalizada && !textoBuscableNovedad(novedad).includes(consultaNormalizada)) {
        return false;
      }

      const respuestas = novedad.respuestas ?? [];
      const hayRespuestasNuevas = respuestas.some(
        (respuesta) => respuesta.leida_por_autor !== true,
      );
      if (filtroRespuesta === "con-respuestas" && respuestas.length === 0) return false;
      if (filtroRespuesta === "sin-respuestas" && respuestas.length > 0) return false;
      if (filtroRespuesta === "nuevas" && !hayRespuestasNuevas) return false;
      return true;
    });
  }, [novedades, texto, tipo, categoria, filtroRespuesta]);
  const priorizadas = useMemo(() => [...filtradas].sort((a, b) => {
    const aSinLeer = (a.respuestas ?? []).some(
      (respuesta) => respuesta.leida_por_autor !== true,
    );
    const bSinLeer = (b.respuestas ?? []).some(
      (respuesta) => respuesta.leida_por_autor !== true,
    );
    if (aSinLeer !== bSinLeer) return aSinLeer ? -1 : 1;
    const fechaA = new Date(a.fecha_registro).getTime();
    const fechaB = new Date(b.fecha_registro).getTime();
    return (Number.isFinite(fechaB) ? fechaB : 0) - (Number.isFinite(fechaA) ? fechaA : 0);
  }), [filtradas]);
  const paginas = Math.max(1, Math.ceil(priorizadas.length / NOVEDADES_POR_PAGINA));
  const paginaActual = Math.min(pagina, paginas);
  const visibles = priorizadas.slice(
    (paginaActual - 1) * NOVEDADES_POR_PAGINA,
    paginaActual * NOVEDADES_POR_PAGINA,
  );
  const respuestasSinLeer = visibles.filter((novedad) =>
    (novedad.respuestas ?? []).some((respuesta) => respuesta.leida_por_autor !== true),
  );
  const otrasVisibles = visibles.filter((novedad) =>
    !(novedad.respuestas ?? []).some((respuesta) => respuesta.leida_por_autor !== true),
  );

  function limpiarFiltros() {
    setTexto("");
    setTipo("todos");
    setCategoria("todos");
    setSearchParams((actuales) => {
      const siguientes = new URLSearchParams(actuales);
      siguientes.delete("respuestas");
      return siguientes;
    }, { replace: true });
    setPagina(1);
  }

  function cambiarFiltroRespuesta(valor: string) {
    setSearchParams((actuales) => {
      const siguientes = new URLSearchParams(actuales);
      if (valor === "todas") siguientes.delete("respuestas");
      else siguientes.set("respuestas", valor);
      return siguientes;
    }, { replace: true });
    setPagina(1);
  }

  if (sesion.isLoading || consulta.isLoading) {
    return <section className="panel">Cargando tus novedades...</section>;
  }

  if (sesion.isError || consulta.isError) {
    return (
      <section className="panel" role="alert">
        <h3>No se pudieron cargar tus novedades</h3>
        <p className="muted">Comprueba tu conexión e inténtalo de nuevo.</p>
        <button className="btn-secondary" onClick={() => consulta.refetch()}>
          Reintentar
        </button>
      </section>
    );
  }

  return (
    <section className="panel">
      <div className="panel-head">
        <div>
          <h3>Mis novedades</h3>
          <p className="muted">Novedades que has registrado.</p>
        </div>
        <span className="count-badge">{filtradas.length} registros</span>
      </div>

      <FiltrosNovedades
        texto={texto}
        onTexto={(valor) => { setTexto(valor); setPagina(1); }}
        tipo={tipo}
        tipos={tipos}
        onTipo={(valor) => { setTipo(valor); setCategoria("todos"); setPagina(1); }}
        categoria={categoria}
        categorias={categorias}
        onCategoria={(valor) => { setCategoria(valor); setPagina(1); }}
        filtroEstado={filtroRespuesta}
        estados={[
          { valor: "todas", etiqueta: "Todas las respuestas" },
          { valor: "con-respuestas", etiqueta: "Con respuestas" },
          { valor: "sin-respuestas", etiqueta: "Sin respuestas" },
          { valor: "nuevas", etiqueta: "Con respuestas nuevas" },
        ]}
        onFiltroEstado={cambiarFiltroRespuesta}
      />

      {novedades.length === 0 ? (
        <div className="empty-state">
          <h4>Aún no has registrado novedades</h4>
          <p>Cuando registres una, aparecerá aquí.</p>
        </div>
      ) : filtradas.length === 0 ? (
        <div className="empty-state">
          <h4>No hay novedades con esos filtros</h4>
          <p>Cambia la búsqueda o los filtros para ver otros registros.</p>
          <button className="btn-secondary" type="button" onClick={limpiarFiltros}>
            Limpiar filtros
          </button>
        </div>
      ) : (
        <>
          <div className="received-list">
            {respuestasSinLeer.length > 0 && (
              <section className="unread-replies-section" aria-label="Novedades con respuestas sin leer">
                <h4>Respuestas sin leer</h4>
                {respuestasSinLeer.map((novedad) => (
                  <TarjetaNovedad
                    key={novedad._id}
                    novedad={novedad}
                    contexto="propia"
                    rutaBase={rutaBase}
                    identiUser={identiUser}
                  />
                ))}
              </section>
            )}
            {otrasVisibles.length > 0 && (
              <section aria-label={respuestasSinLeer.length ? "Otras novedades" : "Mis novedades"}>
                {respuestasSinLeer.length > 0 && <h4>Otras novedades</h4>}
                {otrasVisibles.map((novedad) => (
                  <TarjetaNovedad
                    key={novedad._id}
                    novedad={novedad}
                    contexto="propia"
                    rutaBase={rutaBase}
                    identiUser={identiUser}
                  />
                ))}
              </section>
            )}
          </div>
          <PaginacionNovedades
            total={filtradas.length}
            pagina={paginaActual}
            onCambiar={setPagina}
          />
        </>
      )}
    </section>
  );
}
