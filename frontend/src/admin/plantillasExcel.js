const PLANTILLAS = {
  aprendices: {
    nombre: "plantilla_aprendices.xlsx",
    columnas: ["identi_user", "tipo_id_user", "nombre1_user", "nombre2_user", "apellido1_user", "apellido2_user", "fecha_naci_user", "genero_user", "correo_user", "contrasena_user", "id_ficha"],
    instrucciones: [
      ["Columna", "Qué debes escribir"],
      ["tipo_id_user", "CC, TI, CE, PEP o PPT"],
      ["genero_user", "masculino, femenino u otro"],
      ["fecha_naci_user", "Fecha en formato AAAA-MM-DD"],
      ["contrasena_user", "Contraseña inicial en texto; el sistema la guarda con hash"],
      ["id_ficha", "Código de una ficha existente"],
      ["nombre2_user / apellido2_user", "Opcionales"],
    ],
  },
  coordinadores: {
    nombre: "plantilla_coordinadores.xlsx",
    columnas: ["identi_user", "tipo_id_user", "nombre1_user", "nombre2_user", "apellido1_user", "apellido2_user", "fecha_naci_user", "genero_user", "correo_user", "contrasena_user", "id_area"],
    instrucciones: [
      ["Columna", "Qué debes escribir"],
      ["tipo_id_user", "CC, TI, CE, PEP o PPT"],
      ["genero_user", "masculino, femenino u otro"],
      ["fecha_naci_user", "Fecha en formato AAAA-MM-DD"],
      ["contrasena_user", "Contraseña inicial en texto; el sistema la guarda con hash"],
      ["id_area", "Código numérico de un área existente"],
      ["nombre2_user / apellido2_user", "Opcionales"],
    ],
  },
  instructores: {
    nombre: "plantilla_instructores.xlsx",
    columnas: ["identi_user", "tipo_id_user", "nombre1_user", "nombre2_user", "apellido1_user", "apellido2_user", "fecha_naci_user", "genero_user", "correo_user", "contrasena_user", "tipo_vinculacion", "id_area", "id_coordinador"],
    instrucciones: [
      ["Columna", "Qué debes escribir"],
      ["tipo_id_user", "CC, TI, CE, PEP o PPT"],
      ["genero_user", "masculino, femenino u otro"],
      ["fecha_naci_user", "Fecha en formato AAAA-MM-DD"],
      ["contrasena_user", "Contraseña inicial en texto; el sistema la guarda con hash"],
      ["tipo_vinculacion", "Planta o Contratista"],
      ["id_area", "Código numérico de un área existente"],
      ["id_coordinador", "Número de documento de un coordinador existente"],
      ["nombre2_user / apellido2_user", "Opcionales"],
    ],
  },
};

export async function crearLibroPlantillaExcel(tipo) {
  const plantilla = PLANTILLAS[tipo];
  if (!plantilla) return null;
  const XLSX = await import("xlsx");
  const libro = XLSX.utils.book_new();
  const hojaDatos = XLSX.utils.aoa_to_sheet([plantilla.columnas]);
  hojaDatos["!cols"] = plantilla.columnas.map(() => ({ wch: 22 }));
  XLSX.utils.book_append_sheet(libro, hojaDatos, "Datos");
  XLSX.utils.book_append_sheet(libro, XLSX.utils.aoa_to_sheet(plantilla.instrucciones), "Instrucciones");
  return { XLSX, libro, nombre: plantilla.nombre };
}

export async function descargarPlantillaExcel(tipo) {
  const plantilla = await crearLibroPlantillaExcel(tipo);
  if (plantilla) plantilla.XLSX.writeFile(plantilla.libro, plantilla.nombre);
}
