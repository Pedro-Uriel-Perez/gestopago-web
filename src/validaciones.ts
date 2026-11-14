/**
 * Validaciones del formulario de registro: las mismas reglas que pide el
 * backend (ClienteRequest) para avisar antes de mandar la peticion.
 */

export const CURP =
  /^[A-Z][AEIOU][A-Z]{2}\d{2}(0[1-9]|1[0-2])(0[1-9]|[12]\d|3[01])[HM](AS|BC|BS|CC|CL|CM|CS|CH|DF|DG|GT|GR|HG|JC|MC|MN|MS|NT|NL|OC|PL|QO|QR|SP|SL|SR|TC|TL|TS|VZ|YN|ZS|NE)[B-DF-HJ-NP-TV-Z]{3}[A-Z\d]\d$/
export const RFC = /^[A-ZÑ&]{3,4}\d{6}[A-Z0-9]{3}$/
const SOLO_LETRAS = /^[\p{L} ]+$/u
const CORREO = /^[^@\s]+@[^@\s]+\.[^@\s]+$/
const DIEZ_DIGITOS = /^\d{10}$/
export const REFERENCIA = /^[A-Za-z0-9]{1,60}$/

export type Errores = Record<string, string>

export interface DatosRegistro {
  nombre: string
  segundoNombre: string
  apellidoPaterno: string
  apellidoMaterno: string
  fechaNacimiento: string
  curp: string
  rfc: string
  sexo: string
  nacionalidadId: string
  estadoCivil: string
  correoElectronico: string
  password: string
  confirmarPassword: string
  telefonoMovil: string
  telefonoAlternativo: string
  ocupacion: string
  empresa: string
  ingresoMensual: string
  calle: string
  numeroExterior: string
  numeroInterior: string
  colonia: string
  municipio: string
  estado: string
  codigoPostal: string
  pais: string
}

const nombrePropio = (valor: string, campo: string, opcional = false): string | null => {
  const v = valor.trim()
  if (!v) return opcional ? null : `Escribe tu ${campo}`
  if (v.length < 2 || v.length > 50) return 'Debe tener entre 2 y 50 caracteres'
  if (!SOLO_LETRAS.test(v)) return 'Solo letras y espacios'
  return null
}

/** true si la persona ya cumplio 18 años en la fecha "hoy". */
export const esMayorDeEdad = (fechaNacimiento: string, hoy: Date = new Date()): boolean => {
  const [a, m, d] = fechaNacimiento.split('-').map(Number)
  if (!a || !m || !d) return false
  const cumple18 = new Date(a + 18, m - 1, d)
  return cumple18 <= hoy
}

export const validarRegistro = (d: DatosRegistro, hoy: Date = new Date()): Errores => {
  const e: Errores = {}
  const poner = (campo: keyof DatosRegistro, mensaje: string | null) => {
    if (mensaje) e[campo] = mensaje
  }

  poner('nombre', nombrePropio(d.nombre, 'nombre'))
  poner('segundoNombre', nombrePropio(d.segundoNombre, 'segundo nombre', true))
  poner('apellidoPaterno', nombrePropio(d.apellidoPaterno, 'apellido paterno'))
  poner('apellidoMaterno', nombrePropio(d.apellidoMaterno, 'apellido materno'))

  if (!d.fechaNacimiento) poner('fechaNacimiento', 'Elige tu fecha de nacimiento')
  else if (new Date(d.fechaNacimiento) > hoy) poner('fechaNacimiento', 'No puede ser una fecha futura')
  else if (!esMayorDeEdad(d.fechaNacimiento, hoy)) poner('fechaNacimiento', 'Debes ser mayor de edad (18 años o más)')

  if (!CURP.test(d.curp.trim().toUpperCase())) poner('curp', 'La CURP no tiene un formato válido')
  if (!RFC.test(d.rfc.trim().toUpperCase())) poner('rfc', 'El RFC no tiene un formato válido')
  if (!d.nacionalidadId) poner('nacionalidadId', 'Elige tu nacionalidad')
  if (!d.estadoCivil) poner('estadoCivil', 'Elige tu estado civil')

  const correo = d.correoElectronico.trim()
  if (!correo) poner('correoElectronico', 'Escribe tu correo')
  else if (correo.length > 100) poner('correoElectronico', 'Máximo 100 caracteres')
  else if (!CORREO.test(correo)) poner('correoElectronico', 'El correo no es válido')

  if (d.password.length < 8 || d.password.length > 100) poner('password', 'Debe tener al menos 8 caracteres')
  if (d.confirmarPassword !== d.password) poner('confirmarPassword', 'Las contraseñas no coinciden')
  if (!DIEZ_DIGITOS.test(d.telefonoMovil)) poner('telefonoMovil', 'Debe tener exactamente 10 dígitos')
  if (d.telefonoAlternativo && !DIEZ_DIGITOS.test(d.telefonoAlternativo)) {
    poner('telefonoAlternativo', 'Debe tener exactamente 10 dígitos')
  }

  if (!d.ocupacion.trim()) poner('ocupacion', 'Escribe tu ocupación')
  if (!d.empresa.trim()) poner('empresa', 'Escribe la empresa')
  const ingreso = Number(d.ingresoMensual)
  if (!Number.isFinite(ingreso) || ingreso <= 0) poner('ingresoMensual', 'El ingreso debe ser mayor a cero')

  if (!d.calle.trim()) poner('calle', 'Escribe la calle')
  if (!d.numeroExterior.trim()) poner('numeroExterior', 'Obligatorio')
  if (!d.colonia.trim()) poner('colonia', 'Escribe la colonia')
  if (!d.municipio.trim()) poner('municipio', 'Escribe el municipio')
  if (!d.estado.trim()) poner('estado', 'Escribe el estado')
  if (!/^\d{5}$/.test(d.codigoPostal)) poner('codigoPostal', 'Deben ser 5 dígitos')
  if (!d.pais.trim()) poner('pais', 'Escribe el país')
  return e
}

const opcional = (v: string) => (v.trim() ? v.trim() : null)

/** El cuerpo que espera POST /clientes. */
export const cuerpoRegistro = (d: DatosRegistro) => ({
  nombre: d.nombre.trim(),
  segundoNombre: opcional(d.segundoNombre),
  apellidoPaterno: d.apellidoPaterno.trim(),
  apellidoMaterno: d.apellidoMaterno.trim(),
  fechaNacimiento: d.fechaNacimiento,
  curp: d.curp.trim().toUpperCase(),
  rfc: d.rfc.trim().toUpperCase(),
  sexo: d.sexo,
  nacionalidadId: Number(d.nacionalidadId),
  estadoCivil: d.estadoCivil,
  correoElectronico: d.correoElectronico.trim(),
  password: d.password,
  telefonoMovil: d.telefonoMovil,
  telefonoAlternativo: opcional(d.telefonoAlternativo),
  ocupacion: d.ocupacion.trim(),
  empresa: d.empresa.trim(),
  ingresoMensual: Number(d.ingresoMensual),
  domicilio: {
    calle: d.calle.trim(),
    numeroExterior: d.numeroExterior.trim(),
    numeroInterior: opcional(d.numeroInterior),
    colonia: d.colonia.trim(),
    municipio: d.municipio.trim(),
    estado: d.estado.trim(),
    codigoPostal: d.codigoPostal,
    pais: d.pais.trim(),
  },
})
