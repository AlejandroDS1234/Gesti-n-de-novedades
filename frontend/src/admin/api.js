// Capa de datos del módulo administrativo.
//
// USE_MOCK = true  -> las pantallas funcionan con datos de ejemplo (sin backend).
// USE_MOCK = false -> llama al backend Flask. Los endpoints de abajo son una
//                     propuesta: ajústalos a los que defina el equipo de backend.
//
//   GET  /admin/resumen            -> resumen del tablero
//   GET  /admin/usuarios           -> lista de usuarios
//   GET  /admin/usuarios/:id       -> detalle de un usuario
//   POST /admin/usuarios           -> crear usuario
//   PUT  /admin/usuarios/:id       -> editar usuario
//   POST /admin/usuarios/carga     -> carga masiva (multipart, campo "archivo")

export const USE_MOCK = true;

const BASE = import.meta.env?.VITE_API_URL ?? "http://localhost:8200";
const wait = (ms = 300) => new Promise((r) => setTimeout(r, ms));

async function http(path, options = {}) {
  const res = await fetch(`${BASE}${path}`, { credentials: "include", ...options });
  if (!res.ok) {
    let mensaje = `Error ${res.status}`;
    try {
      mensaje = (await res.json()).mensaje || mensaje;
    } catch {
      /* la respuesta no era JSON */
    }
    throw new Error(mensaje);
  }
  return res.json();
}

/* ---------- Datos de ejemplo ---------- */

let usuariosMock = [
  { id: 1, tipoDoc: "CC", documento: "1130456721", nombres: "Laura Camila", apellidos: "Ortiz Bedoya", correo: "lortiz@misena.edu.co", telefono: "3104567812", rol: "aprendiz", ficha: "2879541", estado: "activo" },
  { id: 2, tipoDoc: "TI", documento: "1007834521", nombres: "Andrés Felipe", apellidos: "Mora Castillo", correo: "afmora@misena.edu.co", telefono: "3157890123", rol: "aprendiz", ficha: "2879541", estado: "activo" },
  { id: 3, tipoDoc: "CC", documento: "94512388", nombres: "Carlos Eduardo", apellidos: "Ramírez Soto", correo: "ceramirez@sena.edu.co", telefono: "3201234567", rol: "instructor", ficha: "", estado: "activo" },
  { id: 4, tipoDoc: "CC", documento: "31987654", nombres: "María Fernanda", apellidos: "Lozano Gil", correo: "mflozano@sena.edu.co", telefono: "3012345678", rol: "coordinador", ficha: "", estado: "activo" },
  { id: 5, tipoDoc: "CC", documento: "1144098231", nombres: "Juan David", apellidos: "Prieto Vélez", correo: "jdprieto@misena.edu.co", telefono: "3186549870", rol: "aprendiz", ficha: "2879612", estado: "inactivo" },
  { id: 6, tipoDoc: "CC", documento: "66845120", nombres: "Sandra Milena", apellidos: "Quintero Ruiz", correo: "smquintero@sena.edu.co", telefono: "3123456789", rol: "instructor", ficha: "", estado: "activo" },
  { id: 7, tipoDoc: "TI", documento: "1006712390", nombres: "Valentina", apellidos: "Cortés Herrera", correo: "vcortes@misena.edu.co", telefono: "3147896541", rol: "aprendiz", ficha: "2879612", estado: "activo" },
  { id: 8, tipoDoc: "CC", documento: "16734098", nombres: "Jorge Iván", apellidos: "Salazar Mejía", correo: "jisalazar@sena.edu.co", telefono: "3002345671", rol: "instructor", ficha: "", estado: "inactivo" },
  { id: 9, tipoDoc: "CC", documento: "1113678452", nombres: "Daniela", apellidos: "Muñoz Peña", correo: "dmunoz@misena.edu.co", telefono: "3169876543", rol: "aprendiz", ficha: "2879703", estado: "activo" },
  { id: 10, tipoDoc: "CC", documento: "38456123", nombres: "Paola Andrea", apellidos: "Giraldo Ortega", correo: "pagiraldo@sena.edu.co", telefono: "3115678901", rol: "coordinador", ficha: "", estado: "activo" },
  { id: 11, tipoDoc: "TI", documento: "1109834567", nombres: "Sebastián", apellidos: "Arias Londoño", correo: "sarias@misena.edu.co", telefono: "3178901234", rol: "aprendiz", ficha: "2879703", estado: "activo" },
  { id: 12, tipoDoc: "CC", documento: "1130987654", nombres: "Natalia", apellidos: "Bermúdez Ríos", correo: "nbermudez@misena.edu.co", telefono: "3134567890", rol: "aprendiz", ficha: "2879541", estado: "activo" },
];

const resumenMock = {
  totales: { registradas: 128, sinLeer: 23, leidas: 105, respondidas: 74 },
  porAmbiente: [
    { label: "Ambiente 107", value: 18 },
    { label: "Lab. Biotecnología", value: 14 },
    { label: "Sala de sistemas", value: 11 },
    { label: "Ambiente 204", value: 9 },
    { label: "Taller", value: 6 },
  ],
  porInstructor: [
    { label: "Instructor 1", value: 12 },
    { label: "Instructor 2", value: 10 },
    { label: "Instructor 3", value: 8 },
    { label: "Instructor 4", value: 6 },
    { label: "Instructor 5", value: 4 },
  ],
  porFicha: [
    { label: "Ficha 1", value: 22 },
    { label: "Ficha 2", value: 17 },
    { label: "Ficha 3", value: 13 },
    { label: "Ficha 4", value: 9 },
    { label: "Ficha 5", value: 5 },
  ],
  ultimas: [
    { fecha: "18/11/2026", tipo: "Aprendiz", generador: "Aprendiz · Ficha 1", destinatario: "Instructores de la ficha", estado: "sin leer" },
    { fecha: "17/11/2026", tipo: "Instructor", generador: "Instructor 2", destinatario: "Coordinador académico", estado: "respondida" },
    { fecha: "17/11/2026", tipo: "Ambiente", generador: "Ambiente 107 · Sede industrial", destinatario: "Por definir", estado: "sin leer" },
    { fecha: "15/11/2026", tipo: "Aprendiz", generador: "Aprendiz · Ficha 3", destinatario: "Instructores de la ficha", estado: "leída" },
    { fecha: "14/11/2026", tipo: "Instructor", generador: "Instructor 4", destinatario: "Coordinador académico", estado: "leída" },
  ],
};

/* ---------- API pública ---------- */

export async function getResumen() {
  if (!USE_MOCK) return http("/admin/resumen");
  await wait();
  return resumenMock;
}

export async function listUsuarios() {
  if (!USE_MOCK) return http("/admin/usuarios");
  await wait();
  return [...usuariosMock];
}

export async function getUsuario(id) {
  if (!USE_MOCK) return http(`/admin/usuarios/${id}`);
  await wait(150);
  const u = usuariosMock.find((x) => x.id === Number(id));
  if (!u) throw new Error("No encontramos este usuario.");
  return u;
}

export async function saveUsuario(datos) {
  if (!USE_MOCK) {
    return datos.id
      ? http(`/admin/usuarios/${datos.id}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(datos),
        })
      : http("/admin/usuarios", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(datos),
        });
  }
  await wait();
  const duplicado = usuariosMock.find((u) => u.documento === datos.documento && u.id !== datos.id);
  if (duplicado) throw new Error("Ya existe un usuario con este número de documento.");
  if (datos.id) {
    usuariosMock = usuariosMock.map((u) => (u.id === datos.id ? { ...u, ...datos } : u));
    return usuariosMock.find((u) => u.id === datos.id);
  }
  const nuevo = { ...datos, id: Math.max(0, ...usuariosMock.map((u) => u.id)) + 1, estado: "activo" };
  usuariosMock = [nuevo, ...usuariosMock];
  return nuevo;
}

// Respuesta esperada del backend:
// { archivo, total, cargados: [{fila, documento, nombre, rol}],
//   rechazados: [{fila, documento, nombre, motivo}],
//   errores: [{fila, campo, mensaje}] }
export async function cargarUsuarios(file) {
  if (!USE_MOCK) {
    const form = new FormData();
    form.append("archivo", file);
    return http("/admin/usuarios/carga", { method: "POST", body: form });
  }
  await wait(900);
  return {
    archivo: file.name,
    total: 6,
    cargados: [
      { fila: 2, documento: "1130111222", nombre: "Karen Ospina Duque", rol: "aprendiz" },
      { fila: 3, documento: "1130111333", nombre: "Mateo Rincón Salas", rol: "aprendiz" },
      { fila: 4, documento: "1130111444", nombre: "Isabela Rojas León", rol: "aprendiz" },
      { fila: 6, documento: "29876543", nombre: "Luz Marina Cárdenas", rol: "instructor" },
    ],
    rechazados: [
      { fila: 5, documento: "1130456721", nombre: "Laura Ortiz Bedoya", motivo: "El documento ya está registrado." },
      { fila: 7, documento: "", nombre: "Pedro Gómez", motivo: "Falta el número de documento." },
    ],
    errores: [
      { fila: 5, campo: "documento", mensaje: "Duplicado: el usuario ya existe en el sistema." },
      { fila: 7, campo: "documento", mensaje: "Campo obligatorio vacío." },
      { fila: 7, campo: "correo", mensaje: "El correo no tiene un formato válido." },
    ],
  };
}
