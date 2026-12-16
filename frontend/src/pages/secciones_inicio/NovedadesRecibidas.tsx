import { useMemo, useState } from "react";
import { useLocation } from "react-router-dom";
import { useSesion } from "../../api/sesion";
import { useNovedadesRecibidas } from "../../api/novedades";
import FiltrosNovedades from "../../components/novedades/FiltrosNovedades";
import PaginacionNovedades, {
  NOVEDADES_POR_PAGINA,
} from "../../components/novedades/PaginacionNovedades";
import TarjetaNovedad from "../../components/novedades/TarjetaNovedad";
import {
  categoriasDeNovedades,
  estaLeida,
  normalizarBusqueda,
  textoBuscableNovedad,
  tiposDeNovedades,
} from "../../utils/novedades";
import "../../css/inicio.css";

export default function NovedadesRecibidas() {
  const location = useLocation();
  const sesion = useSesion(["identi_user"]);
  const identiUser = String(sesion.data?.data?.identi_user ?? "");
  const consulta = useNovedadesRecibidas(identiUser);
  const rutaBase = location.pathname.startsWith("/coordinador")
    ? "/coordinador"
    : "/instructor";
  const novedades = consulta.data ?? [];
  const [texto, setTexto] = useState("");
  const [tipo, setTipo] = useState("todos");
  const [categoria, setCategoria] = useState("todos");
  const [filtroLectura, setFiltroLectura] = useState("todas");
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
      if (filtroLectura === "no-leidas" && estaLeida(novedad)) return false;
      if (filtroLectura === "leidas" && !estaLeida(novedad)) return false;
      return true;
    });
  }, [novedades, texto, tipo, categoria, filtroLectura]);
  const paginas = Math.max(1, Math.ceil(filtradas.length / NOVEDADES_POR_PAGINA));
  const paginaActual = Math.min(pagina, paginas);
  const visibles = filtradas.slice(
    (paginaActual - 1) * NOVEDADES_POR_PAGINA,
    paginaActual * NOVEDADES_POR_PAGINA,
  );
  const noLeidas = visibles.filter((novedad) => !estaLeida(novedad));
  const leidas = visibles.filter(estaLeida);
  const cantidadSinLeer = filtradas.filter((novedad) => !estaLeida(novedad)).length;

  function limpiarFiltros() {
    setTexto("");
    setTipo("todos");
    setCategoria("todos");
    setFiltroLectura("todas");
    setPagina(1);
  }

  if (sesion.isLoading || consulta.isLoading) {
    return <section className="panel">Cargando novedades recibidas...</section>;
  }

  if (sesion.isError || consulta.isError) {
    return (
      <section className="panel" role="alert">
        <h3>No se pudieron cargar las novedades recibidas</h3>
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
          <h3>Novedades recibidas</h3>
          <p className="muted">Revisa las novedades que te enviaron.</p>
        </div>
        <span className="count-badge">{cantidadSinLeer} sin leer</span>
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
        filtroEstado={filtroLectura}
        estados={[
          { valor: "todas", etiqueta: "Todas" },
          { valor: "no-leidas", etiqueta: "No leídas" },
          { valor: "leidas", etiqueta: "Leídas" },
        ]}
        onFiltroEstado={(valor) => { setFiltroLectura(valor); setPagina(1); }}
      />

      {novedades.length === 0 ? (
        <div className="empty-state">
          <h4>No tienes novedades recibidas</h4>
          <p>Cuando te envíen una novedad, aparecerá aquí.</p>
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
        <div className="received-groups">
          {noLeidas.length > 0 && (
            <section aria-labelledby="novedades-no-leidas">
              <h4 className="received-group-title" id="novedades-no-leidas">
                No leídas ({noLeidas.length})
              </h4>
              <div className="received-list">
                {noLeidas.map((novedad) => (
                  <TarjetaNovedad
                    key={novedad._id}
                    novedad={novedad}
                    contexto="recibida"
                    rutaBase={rutaBase}
                    identiUser={identiUser}
                  />
                ))}
              </div>
            </section>
          )}

          {leidas.length > 0 && (
            <section aria-labelledby="novedades-leidas">
              <h4 className="received-group-title" id="novedades-leidas">
                Leídas ({leidas.length})
              </h4>
              <div className="received-list">
                {leidas.map((novedad) => (
                  <TarjetaNovedad
                    key={novedad._id}
                    novedad={novedad}
                    contexto="recibida"
                    rutaBase={rutaBase}
                    identiUser={identiUser}
                  />
                ))}
              </div>
            </section>
          )}
          <PaginacionNovedades
            total={filtradas.length}
            pagina={paginaActual}
            onCambiar={setPagina}
          />
        </div>
      )}
    </section>
  );
}
