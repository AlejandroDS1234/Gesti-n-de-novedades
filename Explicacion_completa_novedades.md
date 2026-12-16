# Manual de lectura del código: sistema de novedades

Este documento explica el código que implementa las novedades propias y recibidas. En vez de resumir el comportamiento en una frase, muestra fragmentos representativos del proyecto y explica qué hace cada instrucción, qué parámetros recibe, qué devuelve, cuándo se ejecuta y cómo se conecta con los demás archivos.

> Los fragmentos se tomaron del código actual, pero algunos se recortaron para concentrarse en la lógica relacionada con novedades. Si una firma o ruta cambia en el proyecto, hay que actualizar también esta guía.

## Índice

1. [Mapa del recorrido](#1-mapa-del-recorrido)
2. [Cloudflare Tunnel, Vite y Flask](#2-cloudflare-tunnel-vite-y-flask)
3. [Forma de los datos guardados](#3-forma-de-los-datos-guardados)
4. [Validación y registro en Flask](#4-validación-y-registro-en-flask)
5. [Servicio que valida SQL y escribe en MongoDB](#5-servicio-que-valida-sql-y-escribe-en-mongodb)
6. [Rutas para listar, abrir y autorizar](#6-rutas-para-listar-abrir-y-autorizar)
7. [Marcar como leída y contar pendientes](#7-marcar-como-leída-y-contar-pendientes)
8. [Hooks de React Query y llamadas HTTP](#8-hooks-de-react-query-y-llamadas-http)
9. [Formulario y conversión de opciones a id/nombre](#9-formulario-y-conversión-de-opciones-a-idnombre)
10. [Tarjetas, agrupación y menú](#10-tarjetas-agrupación-y-menú)
11. [Detalle reutilizable y orden del catálogo](#11-detalle-reutilizable-y-orden-del-catálogo)
12. [Archivos adjuntos: guardar, previsualizar y descargar](#12-archivos-adjuntos-guardar-previsualizar-y-descargar)
13. [MongoDB, Docker y el flujo Git solicitado](#13-mongodb-docker-y-el-flujo-git-solicitado)
14. [Inventario de funciones y archivos](#14-inventario-de-funciones-y-archivos)
15. [Qué está hecho y qué queda pendiente](#15-qué-está-hecho-y-qué-queda-pendiente)

## 1. Mapa del recorrido

```mermaid
sequenceDiagram
  participant U as Usuario / React
  participant V as Vite :3200
  participant F as Flask :8200
  participant P as PostgreSQL
  participant M as MongoDB
  participant D as Disco de adjuntos
  U->>V: FormData o GET /api/...
  V->>F: Proxy /api a backend:8200
  F->>P: Valida usuario, rol, tipo, categoría
  F->>M: Guarda/consulta el documento
  F->>D: Guarda o sirve el adjunto autorizado
  F-->>V: JSON o archivo
  V-->>U: Vista, tarjeta, detalle o descarga
```

PostgreSQL contiene catálogos y datos relacionales que sirven para validar quién puede crear cada tipo de novedad. MongoDB contiene el documento variable de cada novedad y sus destinatarios. Los binarios de archivos viven en el filesystem del backend; Mongo guarda sus metadatos y el nombre interno del archivo.

## 2. Cloudflare Tunnel, Vite y Flask

### Configuración de Vite

Archivo `frontend/vite.config.ts`:

```ts
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 3200,
    host: "0.0.0.0",
    allowedHosts: ["similarly-assignment-stereo-wear.trycloudflare.com"],
    watch: { usePolling: true },
    proxy: {
      "/api": {
        target: "http://backend:8200",
        changeOrigin: true,
      },
    },
  },
});
```

- `defineConfig({...})` entrega a Vite la configuración del proyecto.
- `plugins` activa el transformador de React y el plugin de Tailwind.
- `port: 3200` es el puerto donde se sirve el servidor de desarrollo. Docker publica este puerto.
- `host: "0.0.0.0"` significa escuchar en todas las interfaces del contenedor. Sin esto, un proceso puede quedar accesible solo desde su propio `localhost` y el túnel/contenedor no podría alcanzarlo.
- `allowedHosts` es una lista de nombres de host que Vite acepta en la cabecera HTTP `Host`. El valor presente corresponde al hostname de Cloudflare observado en este proyecto. Quick Tunnel puede asignar otro hostname al reiniciar; si cambia, actualizar esta lista. No se recomienda permitir cualquier host sin necesidad, porque esa protección evita solicitudes con hosts inesperados.
- `watch.usePolling` hace que Vite revise archivos periódicamente. En algunos montajes de Docker los eventos de cambio del filesystem no llegan al contenedor, y polling permite detectar los cambios; consume más recursos que los eventos nativos.
- `proxy["/api"]` le dice a Vite que toda petición que empieza por `/api` se reenvíe al servicio `backend` en el puerto interno 8200. El nombre `backend` se resuelve dentro de la red de Docker Compose; el navegador no conoce ese DNS interno.
- `changeOrigin: true` cambia la cabecera `Host` de la petición reenviada para que corresponda al servicio de destino.

Con esta configuración el navegador abre el frontend por el túnel en el puerto 3200 y pide, por ejemplo, `/api/novedades_recibidas`; Vite reenvía esa llamada a Flask. Si el túnel se configura directamente al puerto 8200, el frontend ya no usa este proxy como punto de entrada y habría que configurar el origen de API y CORS para ese dominio.

### CORS y escucha de Flask

Fragmento de `backend/app.py`:

```python
app = Flask(__name__)
app.secret_key = os.getenv("SECRET_KEY")
CORS(app)
```

- `Flask(__name__)` crea la aplicación Flask. `__name__` permite a Flask ubicar recursos del módulo.
- `os.getenv("SECRET_KEY")` lee la llave desde el entorno, en vez de escribir un secreto en el código.
- `CORS(app)` añade cabeceras de Cross-Origin Resource Sharing. Sirve cuando el frontend y backend tienen orígenes distintos. Con el proxy de Vite normalmente el navegador llama al mismo origen del frontend, así que CORS no es lo que enruta `/api`; esa tarea es del proxy.
- En desarrollo `CORS(app)` sin lista permite un conjunto amplio de orígenes. Para un despliegue público es mejor configurar solo los dominios reales autorizados.

Al ejecutar el módulo directamente:

```python
app.run(host="0.0.0.0", debug=True, port=8200)
```

`host` permite recibir conexiones de fuera del proceso/contenedor; `port` coincide con el destino del proxy; `debug=True` facilita desarrollo, pero el modo debug no debe exponerse en producción.

## 3. Forma de los datos guardados

Ejemplo conceptual del documento Mongo que construye `guardar_novedad` (los nombres de campos se basan en el código):

```json
{
  "autor": {
    "identi_user": "123456",
    "nombre_user": "Nombre Apellido",
    "id_rol": 2
  },
  "id_tipo_novedad": 4,
  "tipo_nombre": "Seguimiento",
  "id_categoria": 9,
  "categoria_nombre": "Acompañamiento",
  "fecha_registro": "fecha de Python",
  "datos": {
    "sede": { "id": "3", "nombre": "Sede Centro" },
    "temas": [
      { "id": "12", "nombre": "Tema A" },
      { "id": "13", "nombre": "Tema B" }
    ],
    "descripcion": "Texto escrito por la persona"
  },
  "destinatarios": [
    {
      "identi_user": "987654",
      "nombre_user": "Persona destinataria",
      "leido": false,
      "fecha_lectura": null,
      "hora_lectura": null
    }
  ],
  "soportes": []
}
```

Cada selector queda como objeto `{id, nombre}` para poder identificar el registro con `id` y presentar la etiqueta `nombre`. Un selector múltiple guarda un arreglo de esos objetos. Los datos de texto libre permanecen como texto. El campo `destinatarios` permite una lectura separada por cada persona.

## 4. Validación y registro en Flask

### Validación del formato de una opción

En `backend/server/routes/rutas_novedades.py`:

```python
def _es_opcion_serializada(valor):
    return (
        isinstance(valor, dict)
        and set(valor) == {"id", "nombre"}
        and isinstance(valor.get("id"), str)
        and bool(valor["id"].strip())
        and isinstance(valor.get("nombre"), str)
        and bool(valor["nombre"].strip())
    )
```

- `valor` es cualquier valor recibido para un campo dinámico.
- `isinstance(valor, dict)` exige un objeto Python (el equivalente al objeto JSON).
- `set(valor) == {"id", "nombre"}` exige exactamente esas dos claves; evita aceptar claves inesperadas en el formato de opción.
- Las dos propiedades deben ser cadenas y no pueden quedar vacías después de quitar espacios con `.strip()`.
- Devuelve `True` si cumple todo; `False` si no.

El validador combinado es:

```python
def _dato_novedad_valido(valor):
    if isinstance(valor, str):
        return True
    if isinstance(valor, list):
        return all(isinstance(item, str) for item in valor) or all(
            _es_opcion_serializada(item) for item in valor
        )
    return _es_opcion_serializada(valor)
```

Acepta texto, listas antiguas de texto, un objeto `{id,nombre}` o una lista de objetos `{id,nombre}`. Mantener el caso de listas de texto da compatibilidad con datos anteriores. No valida aquí que el `id` realmente exista en el catálogo; su función es validar forma/tipos del JSON.

### Endpoint de registro

La ruta es `POST /api/registrar_novedad`. El decorador `@necesita("autenticarse", esta_sesion_guardada, redireccion="/login")` exige que exista una sesión válida. El bloque central es:

```python
id_tipo_novedad_form = request.form.get("id_tipo_novedad", "").strip()
id_categoria_form = request.form.get("id_categoria", "").strip()
datos_json = request.form.get("datos", "")

if not re.fullmatch(r"[1-9][0-9]*", id_tipo_novedad_form):
    return error_response("Debes seleccionar un tipo de novedad", 400)

datos = json.loads(datos_json)
if not isinstance(datos, dict) or not all(
    _dato_novedad_valido(valor) for valor in datos.values()
):
    return error_response("Los campos del formulario no tienen un formato válido", 400)

datos.pop("identi_user", None)
id_novedad = guardar_novedad(
    identi_user=usuario.get("identi_user"),
    id_rol=usuario.get("id_rol"),
    id_tipo_novedad=int(id_tipo_novedad_form),
    id_categoria=int(id_categoria_form) if id_categoria_form else None,
    datos=datos,
    archivos=request.files.getlist("soporte"),
)
```

Explicación paso a paso:

1. `request.form.get(nombre, predeterminado)` extrae los campos de texto enviados como `multipart/form-data`. `.strip()` elimina espacios al inicio y final.
2. `re.fullmatch(r"[1-9][0-9]*", ...)` exige que el tipo sea un entero positivo sin cero inicial. Categoría se valida con la misma regla si no viene vacía.
3. `json.loads(datos_json)` convierte la cadena JSON del formulario en diccionario/listas de Python. Si el JSON es inválido, el `except json.JSONDecodeError` devuelve HTTP 400.
4. `all(...)` revisa cada valor de `datos`; el servidor no confía en que React haya validado correctamente.
5. `datos.pop("identi_user", None)` descarta un identificador que el cliente haya intentado enviar. La identidad válida se toma de `obtener_usuario()` y la sesión del servidor.
6. Los ids de tipo/categoría se convierten a `int`. Si no hay categoría, el servicio recibe `None`.
7. `request.files.getlist("soporte")` obtiene todos los archivos cuyo campo multipart se llama `soporte`.
8. `guardar_novedad(...)` devuelve id de Mongo si guarda, `None` ante algunas validaciones no satisfactorias y puede lanzar `ValueError` o una excepción técnica. La ruta traduce eso a HTTP 400/422/500 y usa `success_response` al terminar bien.

El formulario usa `FormData` porque una petición JSON ordinaria no transporta los archivos en el mismo formato. `FormData` codifica campos y archivos como multipart y el navegador pone automáticamente el encabezado correcto; no se debe fijar manualmente `Content-Type` en este `fetch`.

## 5. Servicio que valida SQL y escribe en MongoDB

Firma actual en `backend/server/services/servicios_novedades.py`:

```python
def guardar_novedad(
    identi_user,
    id_rol,
    id_tipo_novedad,
    id_categoria,
    datos,
    archivos=None,
):
```

Los parámetros son los explicados arriba. `archivos=None` permite llamar el servicio sin adjuntos. Antes de escribir en Mongo, el servicio valida usuario y tipo consultando PostgreSQL. La consulta del tipo:

```python
tipo = ejecutar_consulta(
    """
    SELECT tn.id_tipo_novedad, tn.nom_novedad
    FROM tipo_novedad tn
    JOIN tipo_novedad_roles tnr
      ON tnr.id_tipo_novedad = tn.id_tipo_novedad
    WHERE tn.id_tipo_novedad = %s AND tnr.id_rol = %s
    """,
    (id_tipo_novedad, id_rol),
    "one",
)
```

- `ejecutar_consulta(sql, parametros, "one")` ejecuta SQL parametrizado y pide una fila.
- `%s` son marcadores de parámetros del driver SQL. El driver enlaza los valores de la tupla `(id_tipo_novedad, id_rol)`; evita construir SQL concatenando valores de usuario.
- El `JOIN` exige que el tipo esté asociado al rol que está creando la novedad.
- Si no encuentra fila, no se continúa con el guardado.

El rol determina los destinatarios. El código actual contempla rol `1` con `obtener_instructores_aprendiz(identi_user)` y rol `2` con `obtener_coordinadores_instructor(identi_user)`. Sin destinatarios o ante un rol no configurado levanta `ValueError`; la ruta lo muestra como respuesta 400 explicativa.

Fragmento que construye e inserta el documento:

```python
documento = {
    "autor": {"identi_user": str(identi_user), "nombre_user": nombre, "id_rol": id_rol},
    "id_tipo_novedad": tipo["id_tipo_novedad"],
    "tipo_nombre": tipo["nom_novedad"],
    "fecha_registro": ahora,
    "datos": datos,
    "destinatarios": [
        {"identi_user": d, "nombre_user": nombre_destinatario,
         "leido": False, "fecha_lectura": None, "hora_lectura": None}
        for d in destinatarios
    ],
    "soportes": [],
}
id_guardado = coleccion_novedades.insert_one(documento).inserted_id
```

En el código real `nombre` y `nombre_destinatario` se obtienen con `obtener_usuario_por_id(...)` y `unir_nombre_usuario(...)`; se abrevia aquí para que resalte la estructura. `insert_one` inserta un documento en Mongo y devuelve el `ObjectId` generado. Ese objeto se convierte a texto en el retorno para responder al frontend.

Los archivos se guardan después de insertar el documento. Si una subida o la actualización de metadatos falla, el bloque `except` borra los archivos ya guardados y elimina el documento recién insertado. Esto es una compensación manual para que no quede la novedad apuntando a adjuntos inexistentes. `normalizar_archivos_soporte` prepara la lista; `guardar_archivo_soporte` valida y escribe un archivo; `eliminar_soporte` limpia archivos cuando hay error. El directorio viene de `CARPETA_SOPORTES`.

### Convertir ObjectId y preparar JSON

```python
def _a_object_id(id_novedad):
    try:
        return ObjectId(id_novedad)
    except (InvalidId, TypeError):
        return None

def _serializar(doc):
    if doc is None:
        return None
    doc["_id"] = str(doc["_id"])
    return doc
```

Mongo busca por `_id` como `ObjectId`, mientras el navegador maneja una cadena. `_a_object_id` convierte la cadena o devuelve `None` si no tiene formato válido. `_serializar` vuelve `_id` una cadena para que JSON pueda representarlo. En el código mostrado, la función solo convierte `_id`; otros valores como fechas son preparados por el serializador/respuesta usado en la ruta.

## 6. Rutas para listar, abrir y autorizar

Todas las rutas principales están en `backend/server/routes/rutas_novedades.py`, bajo el blueprint `novedades_bp`. Un blueprint agrupa endpoints para registrarlos juntos en `app.py`.

| Método | Ruta | Función de servicio |
|---|---|---|
| GET | `/api/mis_novedades` | `obtener_novedades_usuario(identi_user)` |
| GET | `/api/mis_novedades/<id_novedad>` | `obtener_novedad_usuario(id_novedad, identi_user)` |
| GET | `/api/mis_novedades/<id_novedad>/lecturas` | `obtener_lecturas_novedad_usuario(id_novedad, identi_user)` |
| GET | `/api/novedades_recibidas` | `obtener_novedades_recibidas(identi_user)` |
| GET | `/api/novedades_recibidas/no_leidas/contador` | `contar_novedades_no_leidas(identi_user)` |
| GET | `/api/novedades/<id_novedad>` | `obtener_novedad_recibida(id_novedad, identi_user)` |
| POST | `/api/novedades/<id_novedad>/leida` | `marcar_como_leida(id_novedad, identi_user)` |
| GET | `/api/novedades/<id_novedad>/soportes/<nombre_guardado>` | `obtener_soporte_novedad_recibida(...)` |
| GET | `/api/mis_novedades/<id_novedad>/soportes/<nombre_guardado>` | `obtener_soporte_novedad_usuario(...)` |
| POST | `/api/registrar_novedad` | `guardar_novedad(...)` |

Las rutas extraen `identi_user` de `obtener_usuario()` después de pasar el decorador de autenticación. No aceptan la identidad como parámetro libre del URL/body. Luego pasan esa identidad a la consulta Mongo para limitar resultados.

Ejemplo del patrón del listado:

```python
@novedades_bp.route("/api/novedades_recibidas", methods=["GET"])
@necesita("autenticarse", esta_sesion_guardada, redireccion="/login")
def novedades_recibidas():
    usuario = obtener_usuario()
    identi_user = usuario.get("identi_user") if usuario else None
    if not identi_user:
        return error_response("No se encontró el usuario de la sesión", 401)
    novedades = obtener_novedades_recibidas(identi_user)
    return success_response(data=novedades)
```

`@route` asocia URL y método HTTP con una función. `@necesita(...)` revisa sesión antes de ejecutar la función. `401` indica falta de identidad/autenticación; si el usuario no es autor/destinatario, la función de servicio devuelve `None` y la ruta usa `404`, sin revelar una novedad ajena. En implementación hay `try/except` con `current_app.logger.exception(...)`: registra el detalle técnico en servidor y responde mensaje controlado al navegador.

`obtener_novedades_usuario` y `obtener_novedades_recibidas` usan `find(filtro, proyeccion).sort("fecha_registro", DESCENDING)`. El primer objeto limita por `autor.identi_user`; el segundo por `destinatarios.identi_user`. La proyección solicita solo las propiedades necesarias para cada tarjeta. `DESCENDING` ordena lo más reciente primero.

## 7. Marcar como leída y contar pendientes

### Operación atómica en Mongo

```python
def marcar_como_leida(id_novedad, identi_user):
    oid = _a_object_id(id_novedad)
    if oid is None or not identi_user:
        return None
    resultado = coleccion_novedades.update_one(
        {
            "_id": oid,
            "destinatarios": {
                "$elemMatch": {
                    "identi_user": str(identi_user),
                    "leido": {"$ne": True},
                }
            },
        },
        {"$set": {
            "destinatarios.$.leido": True,
            "destinatarios.$.fecha_lectura": datetime.now(),
        }},
    )
```

- Parámetros: `id_novedad` es el ObjectId como texto; `identi_user` es el destinatario que está abriendo.
- `update_one(filtro, cambio)` actualiza como máximo un documento.
- `$elemMatch` exige que un mismo elemento de `destinatarios` tenga el id solicitado y no esté ya leído.
- El operador posicional `$` en `destinatarios.$...` apunta al elemento del arreglo que coincidió con el filtro. Así una persona no marca como leída la copia de los demás destinatarios.
- `$set` modifica solo `leido` y `fecha_lectura`; no reemplaza el documento entero.
- Devuelve `True` si actualizó; si no actualizó, hace una segunda búsqueda para distinguir “ya estaba leída” (`False`) de “no existe/no soy destinatario” (`None`).

### Conteo sin bajar todos los documentos

```python
def contar_novedades_no_leidas(identi_user):
    if not identi_user:
        return 0
    return coleccion_novedades.count_documents({
        "destinatarios": {
            "$elemMatch": {
                "identi_user": str(identi_user),
                "leido": {"$ne": True},
            }
        }
    })
```

`count_documents` cuenta en la base los documentos que cumplen el filtro; no trae a Python todos los detalles de las novedades. `$ne: True` cuenta como pendientes valores falsos o ausentes, y `$elemMatch` mantiene el id y el estado de lectura vinculados al mismo destinatario.

### Temporizador de lectura en la página de detalle

Código de `DetalleNovedadRecibida.tsx`:

```tsx
useEffect(() => {
  if (!novedad || leida || marcar.isPending || marcar.isSuccess || marcar.isError) return;
  const temporizador = window.setTimeout(() => marcar.mutate(id), 5000);
  return () => window.clearTimeout(temporizador);
}, [id, leida, marcar.isError, marcar.isPending, marcar.isSuccess,
    marcar.mutate, novedad?._id]);
```

`useEffect` ejecuta efectos externos cuando cambian sus dependencias. El callback solo crea el temporizador si ya cargó la novedad, no está leída y la mutación no está pendiente, completa o fallida. `setTimeout(fn, 5000)` programa la mutación para cinco segundos después. El `return` del efecto limpia el timer al cambiar de novedad/desmontar el componente, por ejemplo al salir antes de los cinco segundos. La lista de dependencias hace que React vuelva a evaluar el efecto si cambian estado, id o mutación.

`marcar.mutate(id)` dispara la mutación HTTP. En caso de error, la página muestra **Reintentar**, que resetea el estado visual de la mutación y la vuelve a ejecutar. El temporizador solo prueba permanencia en la página; no prueba que se haya leído cada palabra.

## 8. Hooks de React Query y llamadas HTTP

`frontend/src/api/novedades.ts` reúne tipos, funciones `fetch` y hooks. React Query administra estados de carga/error, caché e invalidación.

### Hook para el listado

```ts
export function useNovedadesRecibidas(identiUser: string) {
  return useQuery({
    queryKey: ["novedades-recibidas", identiUser],
    queryFn: consultarNovedadesRecibidas,
    enabled: Boolean(identiUser),
  });
}
```

- `identiUser` identifica la sesión activa. No se manda en el URL: el backend lo lee de la cookie/sesión.
- `queryKey` es la identidad de caché. Separar por usuario evita reutilizar resultados de otra sesión.
- `queryFn` llama `fetch("/api/novedades_recibidas")`, revisa `response.ok` y `success`, y devuelve `data`; ante un error lanza `Error` para que `useQuery` lo exponga como `isError`.
- `enabled` evita ejecutar la petición mientras todavía no se conoce el usuario.

### Hook para contador de pendientes

```ts
export function useContadorNovedadesNoLeidas(identiUser: string) {
  return useQuery({
    queryKey: ["novedades-recibidas", "no-leidas", identiUser],
    queryFn: consultarContadorNovedadesNoLeidas,
    enabled: Boolean(identiUser),
    staleTime: 10_000,
    refetchInterval: 30_000,
  });
}
```

`consultarContadorNovedadesNoLeidas()` hace GET a `/api/novedades_recibidas/no_leidas/contador`, espera `{success, data: {cantidad}}` y devuelve el número. La clave identifica un caché separado del listado. `staleTime` de diez segundos evita pedir de nuevo si el dato es muy reciente; `refetchInterval` actualiza cada treinta segundos mientras el componente está montado. Retorna un objeto Query, por lo que el número está en `.data`, y también existen `.isLoading`, `.isError` y `.refetch()`.

### Mutación de lectura e invalidación

```ts
export function useMarcarNovedadComoLeida(identiUser: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: marcarNovedadComoLeida,
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["novedades-recibidas", identiUser] }),
        queryClient.invalidateQueries({
          queryKey: ["novedades-recibidas", "no-leidas", identiUser],
        }),
        queryClient.invalidateQueries({ queryKey: ["novedad-recibida", identiUser] }),
      ]);
    },
  });
}
```

`useMutation` representa una acción que escribe datos (POST). `mutationFn` llama `/api/novedades/{id}/leida`. `onSuccess` corre solo si el servidor respondió exitosamente. `invalidateQueries` marca las cachés relacionadas como obsoletas para refrescarlas: así el listado mueve la tarjeta a “Leídas”, el contador baja y el detalle recibe la fecha actualizada. `Promise.all` espera las invalidaciones juntas.

Los hooks de detalle `useNovedadRecibida(idNovedad, identiUser)` y `useNovedadUsuario(idNovedad, identiUser)` usan claves distintas y solo se habilitan si existen id y usuario. `useLecturasNovedad(idNovedad, identiUser, enabled)` además exige `enabled`; por eso se puede cargar la lista de lectores solo cuando el panel se expande.

## 9. Formulario y conversión de opciones a id/nombre

El catálogo de `catalogo_tipos_novedades.ts` declara campos, etiquetas, tipos, orden, ancho, opciones y fuentes dinámicas. El componente `ControlDinamico` presenta el control adecuado y consulta opciones dinámicas mediante `useOpcionesNovedad(fuente, padreId)`. En el formulario, el estado conserva los ids seleccionados como strings: esto permite que campos dependientes consulten usando el id padre.

### Al enviar, encontrar el nombre y serializar

Fragmento de `SelectorFormularioNovedad.tsx`:

```tsx
const opciones = campo.opciones ?? (campo.fuenteOpciones
  ? queryClient.getQueryData<OpcionCampo[]>([
      "opciones-novedad-prueba",
      campo.fuenteOpciones,
      campo.dependeDe ? valores[campo.dependeDe] : undefined,
    ])
  : undefined);

if (Array.isArray(valorSeleccionado)) {
  const seleccionadas = valorSeleccionado.map((id) =>
    opciones.find((opcion) => opcion.id === id),
  );
  datosNovedad[campo.nombre] = seleccionadas.map((opcion) => ({
    id: opcion!.id,
    nombre: opcion!.nombre,
  }));
}
```

`campo.opciones` contiene opciones estáticas del catálogo. Si no las hay y existe `fuenteOpciones`, `queryClient.getQueryData(clave)` busca en caché las opciones ya descargadas. La clave debe coincidir con la usada en el hook, incluyendo fuente y padre para no confundir listas dependientes. Para una selección múltiple, `valorSeleccionado` es un arreglo de ids; `map` busca el objeto correspondiente a cada uno y se guarda el arreglo con `{id,nombre}`. El código real antes verifica que ninguna opción resulte `undefined`; si falta alguna etiqueta, detiene el envío y solicita volver a seleccionar. La notación `opcion!` indica a TypeScript que ese caso ya fue comprobado.

Para un campo simple se busca el objeto cuyo `id` coincide con el valor elegido y se guarda el mismo par `{id,nombre}`. Luego:

```tsx
formularioDatos.set("id_tipo_novedad", tipoActual?.id_tipo_novedad ?? "");
formularioDatos.set("id_categoria", categoriaActual?.id_categoria ?? "");
formularioDatos.set("datos", JSON.stringify(datosNovedad));
archivosSoporte.forEach((archivo) => {
  formularioDatos.append("soporte", archivo, archivo.name);
});
mutate(formularioDatos, { onSuccess, onError });
```

`set` crea/reemplaza los campos de `FormData`; `JSON.stringify` convierte el objeto variable a texto JSON; `append` agrega cada archivo con el mismo nombre de campo para que Flask los lea con `getlist("soporte")`; `mutate` invoca `useRegistrarNovedad`. En éxito limpia formulario/estado y redirige; en error muestra el mensaje al usuario.

### Cambio de un campo dependiente

La función `cambiarCampo(nombre, valor)` actualiza el valor del control. Si cambia una sede, ficha o persona, identifica campos descendientes por `dependeDe` y los vacía para impedir guardar una combinación vieja con un padre nuevo. Para los campos tipo `checkbox-group`, vacía a `[]`; para otros, a `""`. Esto sirve para relaciones padre-hijo y evita estados inconsistentes.

## 10. Tarjetas, agrupación y menú

### Una tarjeta para propias y recibidas

Props de `TarjetaNovedad`:

```ts
type TarjetaNovedadProps = {
  novedad: NovedadRecibida;
  contexto: "recibida" | "propia";
  rutaBase: string;
  identiUser: string;
};
```

- `novedad`: información resumida de la novedad.
- `contexto`: decide si se construye URL propia o recibida y qué información mostrar.
- `rutaBase`: prefijo del rol, como `/instructor` o `/coordinador`.
- `identiUser`: permite consultar lecturas de una novedad propia.

```tsx
const destino = contexto === "propia"
  ? `${rutaBase}/mis_novedades/${encodeURIComponent(novedad._id)}`
  : `${rutaBase}/novedades_recibidas/${encodeURIComponent(novedad._id)}`;
```

El operador ternario elige una ruta según el contexto. `encodeURIComponent` protege caracteres especiales en el id usado en URL. La tarjeta envuelve su encabezado con `<Link to={destino}>`, así un clic abre el detalle. La tarjeta presenta tipo, categoría si hay, fecha, autor o “Registrada por ti”, y estado leído para recibidas. Evita renderizar todo el texto del formulario en la lista.

### Separar leídas y no leídas

En `NovedadesRecibidas.tsx`:

```tsx
const novedades = consulta.data ?? [];
const noLeidas = novedades.filter((novedad) => !estaLeida(novedad));
const leidas = novedades.filter(estaLeida);
const cantidadSinLeer = contadorNoLeidas.data ?? noLeidas.length;
```

`?? []` usa lista vacía mientras React Query no tenga resultados. `filter` crea dos arreglos sin alterar la respuesta original. `estaLeida` interpreta el estado del destinatario actual. El contador del backend es preferido; el número calculado desde la lista es respaldo mientras el endpoint aún no devuelve dato. Después cada arreglo se dibuja en su sección y usa el componente `TarjetaNovedad` compartido.

`MisNovedades.tsx` obtiene `useNovedadesUsuario(identiUser)` y pinta las mismas tarjetas con `contexto="propia"`. `PanelLecturasNovedad` aparece al desplegar **Ver quiénes la leyeron** y separa en dos listas a los que leyeron y a los pendientes. Su query usa `enabled=true` solo porque el panel se monta cuando `mostrarLecturas` es verdadero.

### Rutas React y menús laterales

En `frontend/src/routes/routes.tsx` están las rutas bajo bases con protección de sesión:

```tsx
<Route path="mis_novedades" element={<MisNovedades />} />
<Route path="mis_novedades/:id" element={<DetalleNovedadPropia />} />
<Route path="novedades_recibidas" element={<NovedadesRecibidas />} />
<Route path="novedades_recibidas/:id" element={<DetalleNovedadRecibida />} />
```

`:id` es un segmento variable; `useParams()` lo recupera dentro del detalle. Las rutas reales llevan prefijo de rol. El instructor tiene ambas secciones; el coordinador tiene recibidas; el aprendiz tiene propias según las rutas actuales. Los archivos `BaseInstructor.tsx`, `BaseCoordinador.tsx`, `BaseAprendiz.tsx` envían al `Sidebar` un arreglo `opciones` con `nombre`, `icono` y `pagina`. Ese arreglo produce los enlaces del menú.

## 11. Detalle reutilizable y orden del catálogo

`DetalleNovedadPropia.tsx` consulta por `useNovedadUsuario(id, identiUser)` y pasa el objeto a:

```tsx
<DetalleNovedadCompartido novedad={consulta.data} contexto="propia" />
```

El detalle recibido hace lo mismo con `contexto="recibida"`. Compartir vista evita duplicar orden, formato de datos y adjuntos; el parámetro `contexto` modifica rótulos y rutas de soporte.

### Recuperar los metadatos del catálogo

Código de `metadatosDeCampos(novedad)` resumido literalmente en su lógica:

```ts
const rol = catalogoTiposNovedad.find(
  (item) => item.id_rol === String(novedad.autor?.id_rol ?? ""),
);
const tipo = rol?.Tipos_novedad.find(
  (item) => item.id_tipo_novedad === String(novedad.id_tipo_novedad ?? ""),
);
const categoria = tipo?.categorias.find(
  (item) => item.id_categoria === String(novedad.id_categoria ?? ""),
);
const campos = [...(tipo?.campos_independientes ?? []), ...(categoria?.campos ?? [])];
return new Map(campos.map((campo, orden) => [campo.nombre, {
  etiqueta: campo.etiqueta,
  tipo: campo.tipo,
  orden,
  ancho: Boolean(campo.ancho || campo.tipo === "textarea" || campo.tipo === "checkbox-group"),
}]));
```

`find` recorre el catálogo para encontrar primero rol, luego tipo y luego categoría. `String(...)` normaliza ids numéricos y de texto para compararlos. `?.` (optional chaining) evita error si falta una categoría/tipo. `?? []` permite combinar listas vacías cuando no hay campos. El índice `orden` asignado por `map` conserva la posición en catálogo. `new Map` permite recuperar metadato por clave de campo. `ancho` fuerza ancho completo si el catálogo lo pide o si es un área de texto/grupo de selección.

### Ordenar y mostrar los valores

```ts
return Object.entries(novedad.datos ?? {})
  .map(([nombre, valor], ordenOriginal) => ({
    nombre, valor, ordenOriginal, metadato: metadatos.get(nombre),
  }))
  .filter(({ valor }) => mostrarDato(valor).trim().length > 0)
  .sort((a, b) =>
    (a.metadato?.orden ?? Number.MAX_SAFE_INTEGER)
      - (b.metadato?.orden ?? Number.MAX_SAFE_INTEGER)
    || a.ordenOriginal - b.ordenOriginal,
  );
```

`Object.entries` convierte `{campo: valor}` en pares enumerables. `.map` les agrega posición de guardado y metadatos del catálogo. `.filter` evita campos vacíos. `.sort` los ordena por índice del catálogo; si no existe metadato, usa un número muy grande para enviarlo al final; si empatan, respeta el orden original. El render usa `<dl>`, `<dt>` y `<dd>` para expresar semánticamente etiqueta y dato.

Para select múltiple:

```tsx
<ul className="detail-data-options-list">
  {valor.map((opcion, indice) => (
    <li key={...}>{mostrarDato(opcion)}</li>
  ))}
</ul>
```

Cada opción se convierte en elemento separado, en vez de concatenarla como párrafo. La clave React debe ser estable; aquí usa id de la opción y el índice. CSS limita la altura de `.detail-data-options-list` y aplica `overflow-y: auto`; por eso muchos puntos generan scroll dentro del campo y no una página excesivamente larga.

## 12. Archivos adjuntos: guardar, previsualizar y descargar

### URL de soporte

```ts
function urlSoporte(contexto, idNovedad, soporte, preview = false) {
  const raiz = contexto === "propia" ? "/api/mis_novedades" : "/api/novedades";
  const base = `${raiz}/${encodeURIComponent(idNovedad)}/soportes/` +
    encodeURIComponent(soporte.nombre_guardado ?? "");
  return preview ? `${base}?preview=1` : base;
}
```

Los parámetros son contexto de autorización, id de la novedad, metadatos del soporte y una bandera `preview`. La novedad propia usa endpoint `/api/mis_novedades/...`; la recibida usa `/api/novedades/...`. El nombre interno guardado se usa en ruta y se codifica para URL. `?preview=1` pide una respuesta inline para formatos autorizados a previsualizar; si no, la ruta sirve como descarga.

### La ruta Flask decide inline o descarga

El handler de soporte recupera el archivo solo después de verificar usuario y acceso. El núcleo es:

```python
tipo_mime = mimetypes.guess_type(nombre_original)[0] or "application/octet-stream"
puede_previsualizar = tipo_mime == "application/pdf" or tipo_mime.startswith("image/")
previsualizar = request.args.get("preview") == "1" and puede_previsualizar
respuesta = send_file(
    soporte["ruta"],
    mimetype=tipo_mime,
    as_attachment=not previsualizar,
    download_name=nombre_original,
    conditional=True,
)
respuesta.headers["X-Content-Type-Options"] = "nosniff"
respuesta.headers["Cache-Control"] = "private, no-store"
```

`guess_type` infiere el MIME por extensión. `application/octet-stream` es el fallback genérico. Solo PDF e imágenes reciben inline desde la ruta; `send_file` usa `as_attachment=True` para descarga cuando no es previsualización. `download_name` fija el nombre humano del archivo. `conditional=True` permite respuestas HTTP condicionales/parciales según soporte de Flask/Werkzeug. `nosniff` pide al navegador no adivinar otro tipo; `private, no-store` evita cache compartido de adjuntos protegidos.

### Miniatura de PDF

`MiniaturaPdf({url,nombre})` hace `fetch(url)`, convierte la respuesta a `arrayBuffer`, carga dinámicamente `pdfjs-dist`, obtiene la primera página y dibuja en `<canvas>`. El parámetro `url` es la URL autorizada de preview; `nombre` se usa en el texto accesible. Se limita escala al ancho objetivo y se usa `devicePixelRatio` para nitidez. `AbortController` detiene fetch al desmontar; el estado `activo` evita actualizar un componente ya retirado. El canvas no crea barra de scroll del PDF completo porque solo dibuja una página pequeña.

### Modal centrado y descarga

`ModalSoporte({contexto,idNovedad,soporte,onCerrar})` abre un `<dialog>` mediante `showModal()`. El navegador centra el diálogo modal respecto al viewport y el CSS `.detail-viewer-dialog` ajusta tamaño/posición; al desmontarse se cierra. `onCancel` maneja Escape, el clic en el fondo permite cerrar, y el botón de cerrar llama `onCerrar` para limpiar `soporteAbierto`. Se muestra imagen/iframe PDF/vista de Office según extensión y se mantiene el enlace de descarga.

- PDF: `pdfjs-dist` para miniatura canvas y visor del navegador en el modal.
- DOCX: import dinámico de `docx-preview`; `renderAsync(blob, contenedor)` renderiza en el panel cuando se pide la previsualización.
- XLS/XLSX: import dinámico de `xlsx`; lee la primera hoja y limita la vista previa a un conjunto de filas/columnas para no cargar/renderizar una hoja entera.
- DOC viejo: no hay vista local, así que informa y conserva descarga.
- Imágenes PNG/JPG/JPEG: `<img>` muestra miniatura y tamaño grande.

La descarga es el archivo original, mientras la previsualización es una representación. Para archivos grandes, diseños complejos o funciones avanzadas de Office, descargar es más fiel. El backend protege las rutas con sesión y autorización; `backend/app.py` también bloquea el acceso alternativo a los soportes por la carpeta estática pública.

## 13. MongoDB, Docker y el flujo Git solicitado

Parte de `docker-compose.yml` actual:

```yaml
database:
  volumes:
    - ./database/db-init:/docker-entrypoint-initdb.d
    - db_data:/var/lib/postgresql
mongo:
  volumes:
    - mongo_data:/data/db
```

PostgreSQL tiene una carpeta de scripts iniciales montada; Mongo solo tiene un volumen persistente. `mongo_data` sobrevive a reiniciar/eliminar el contenedor, pero no se incluye en Git. Por eso `git pull` no copia los documentos que se guardaron en el volumen de Mongo. El SQL `database/db-init/gestion_de _novedades.sql` sí es un archivo versionable y contiene `COPY` con datos (se observaron 16 bloques), además de estructura.

Para lograr el flujo pedido (`docker compose down -v` + `docker compose up`) hace falta agregar al repositorio una semilla/exportación de Mongo y montarla en el directorio de inicialización de la imagen, o agregar un servicio/script que importe la semilla cuando el volumen esté vacío. Esa configuración **no está hecha aún** en `docker-compose.yml`. También se necesitan los binarios de adjuntos: una exportación de documentos no contiene los archivos almacenados en el disco del backend.

**Cuidado:** `docker compose down -v` elimina todos los volúmenes declarados por el proyecto, en esta configuración `db_data` y `mongo_data`. El SQL se puede reimportar desde `db-init` al crear Postgres vacío, pero los documentos Mongo se perderán si no existe semilla/exportación en Git. Los adjuntos también se perderán si no están respaldados/versionados por separado. No ejecutar para conservar datos locales sin tener respaldo.

Alternativas de formato:

- `mongoexport`/`mongoimport`: JSON legible y con diffs útiles en Git; hay que decidir cómo guardar ObjectIds/fechas y vigilar el tamaño.
- `mongodump`/`mongorestore`: herramientas de respaldo/restauración completas para colecciones; el resultado binario es menos fácil de revisar en un diff Git.

Referencias oficiales: [imagen Mongo en Docker](https://hub.docker.com/_/mongo), [`mongoexport`](https://www.mongodb.com/docs/database-tools/mongoexport/), [`mongoimport`](https://www.mongodb.com/docs/database-tools/mongoimport/), [`mongodump`](https://www.mongodb.com/docs/database-tools/mongodump/) y [`mongorestore`](https://www.mongodb.com/docs/database-tools/mongorestore/).

## 14. Inventario de funciones y archivos

### Backend

| Función | Parámetros y retorno/uso |
|---|---|
| `_es_opcion_serializada(valor)` | Valida un objeto de opción `{id,nombre}`; retorna boolean. |
| `_dato_novedad_valido(valor)` | Valida texto, lista compatible o una/varias opciones serializadas; retorna boolean. |
| `opciones_prueba(fuente)` | GET; `fuente` identifica catálogo y `padre_id` opcional filtra dependientes; retorna JSON. |
| `guardar_novedad(identi_user,id_rol,id_tipo_novedad,id_categoria,datos,archivos=None)` | Valida catálogos, resuelve destinatarios, inserta documento y metadatos de adjuntos; retorna id o `None`, puede lanzar `ValueError`. |
| `_a_object_id(id_novedad)` | Convierte texto a `ObjectId`; inválido -> `None`. |
| `_serializar(doc)` | Cambia `_id` a texto antes de JSON. |
| `obtener_novedades_usuario(identi_user)` | Lista propia más reciente primero. |
| `obtener_novedad_usuario(id_novedad,identi_user)` | Detalle solo para autor. |
| `obtener_lecturas_novedad_usuario(id_novedad,identi_user)` | Lista destinatarios/estado/fecha solo para autor. |
| `obtener_novedades_recibidas(identi_user)` | Lista donde está el destinatario actual. |
| `contar_novedades_no_leidas(identi_user)` | Cuenta documentos pendientes del usuario en Mongo. |
| `obtener_novedad_recibida(id_novedad,identi_user)` | Detalle solo para destinatario. |
| `obtener_soporte_novedad_recibida(...)` / `obtener_soporte_novedad_usuario(...)` | Comprueba pertenencia y valida ruta del archivo. |
| `marcar_como_leida(id_novedad,identi_user)` | Actualiza la lectura individual; True/False/None. |
| `crear_indices()` | Crea índices Mongo para autor, destinatario/fecha, destinatario/lectura, estado y ficha. La función existe; en las búsquedas del código revisado no se encontró llamada automática a ella. |

Archivos: `backend/app.py` registra blueprints/CORS/protección estática; `backend/server/routes/rutas_novedades.py` traduce HTTP, sesión y JSON; `backend/server/services/servicios_novedades.py` implementa consultas/escritura; `backend/server/services/servicios_archivos.py` gestiona archivos.

### Frontend

| Archivo o función | Qué recibe/hace |
|---|---|
| `consultarOpciones(fuente,padreId?)` | GET a opciones; convierte id/nombre a strings. |
| `useOpcionesNovedad(fuente,padreId?)` | Query de opciones, con clave por fuente/padre y condición de dependencia. |
| `useRegistrarNovedad()` | Mutación POST multipart `/api/registrar_novedad`. |
| `useNovedadesUsuario(identiUser)` / `useNovedadesRecibidas(identiUser)` | Queries de listas, separadas por caché de usuario. |
| `useNovedadUsuario(idNovedad,identiUser)` / `useNovedadRecibida(...)` | Query de detalle propio/recibido. |
| `useLecturasNovedad(idNovedad,identiUser,enabled)` | Query diferida de lecturas para panel del autor. |
| `useContadorNovedadesNoLeidas(identiUser)` | Query contador, espera sesión, refresca cada 30 s. |
| `useMarcarNovedadComoLeida(identiUser)` | Mutación POST y refresco de caches relacionadas. |
| `TarjetaNovedad({novedad,contexto,rutaBase,identiUser})` | Card compartida; link al detalle y panel opcional de lecturas propias. |
| `DetalleNovedadCompartido({novedad,contexto})` | Ordena y presenta datos/soportes para ambas clases de detalle. |
| `DetalleNovedadRecibida()` | Lee params/sesión, consulta detalle, inicia timer de 5 s y permite reintentar. |
| `DetalleNovedadPropia()` | Lee params/sesión, consulta detalle de autor y usa presentación compartida. |

Otros archivos importantes: `frontend/src/api/novedades.ts`; `frontend/src/pages/registrar_novedad/formularios/SelectorFormularioNovedad.tsx`; `catalogo_tipos_novedades.ts`; `frontend/src/pages/secciones_inicio/{MisNovedades,NovedadesRecibidas,DetalleNovedadPropia,DetalleNovedadRecibida}.tsx`; `frontend/src/components/novedades/{TarjetaNovedad,DetalleNovedadCompartido}.tsx`; `frontend/src/routes/routes.tsx`; `frontend/src/assets/components/Header.tsx`; bases de menú por rol; `frontend/src/css/inicio.css`.

## 15. Qué está hecho y qué queda pendiente

Implementado según el código revisado: allowlist del hostname de Cloudflare en Vite, proxy `/api`, CORS en Flask, endpoints/hook de novedades propias y recibidas, lecturas por destinatario, contador usado por `Header`, tarjetas compartidas, detalle propio/recibido compartido, orden de catálogo, opciones guardadas como id/nombre, scroll en listas largas, adjuntos con preview/modal/descarga y el temporizador automático de cinco segundos.

Pendiente: guardar una semilla/exportación Mongo en Git y conectarla a Compose para restaurar en volumen vacío; decidir respaldo y restauración del filesystem con adjuntos; considerar hostname temporal al regenerarse Quick Tunnel; restringir CORS y reemplazar servidor Vite de desarrollo al desplegar producción.

Se revisó el código para documentar estos ejemplos. No se ejecutaron builds ni pruebas al preparar este manual; por tanto, el texto explica la implementación y no afirma que cada flujo haya sido probado de extremo a extremo.
