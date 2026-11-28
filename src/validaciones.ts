/**
 * Validaciones del formulario de registro y del perfil: las mismas reglas
 * que pide el backend, campo por campo, para avisar mientras el cliente
 * escribe que le falta o que esta mal.
 */
import { curpCoincide, rfcCoincide } from './curp'

/** Forma de la CURP; el mes, el dia y la clave de estado se revisan aparte (esCurpValida). */
const FORMA_CURP = /^[A-Z][AEIOU][A-Z]{2}\d{6}[HM][A-Z]{2}[B-DF-HJ-NP-TV-Z]{3}[A-Z\d]\d$/
const ESTADOS_CURP = new Set(
  'AS BC BS CC CL CM CS CH DF DG GT GR HG JC MC MN MS NT NL OC PL QT QO QR SP SL SR TC TL TS VZ YN ZS NE'.split(' '),
)

/** Las mismas reglas que PatronesValidacion.CURP del backend. */
export const esCurpValida = (curp: string): boolean => {
  if (!FORMA_CURP.test(curp)) return false
  const mes = Number(curp.slice(6, 8))
  const dia = Number(curp.slice(8, 10))
  return mes >= 1 && mes <= 12 && dia >= 1 && dia <= 31 && ESTADOS_CURP.has(curp.slice(11, 13))
}
export const RFC = /^[A-ZÑ&]{3,4}\d{6}[A-Z0-9]{3}$/
const SOLO_LETRAS = /^[\p{L} ]+$/u
/** Igual que PatronesValidacion.CORREO: dominio completo con terminacion de 2+ letras. */
export const CORREO = /^[A-Za-z0-9._%+-]+@(?:[A-Za-z0-9-]+\.)+[A-Za-z]{2,}$/
export const REFERENCIA = /^[A-Za-z0-9]{1,60}$/

export const LIMITES = {
  nombre: { min: 2, max: 64 },
  apellido: { min: 2, max: 50 },
  calle: { min: 3, max: 63 },
  codigoPostal: { min: 5, max: 10 },
  password: { min: 8, max: 100 },
  correo: 100,
} as const

export type Errores = Record<string, string>

export interface DatosDomicilio {
  pais: string
  codigoPostal: string
  colonia: string
  municipio: string
  estado: string
  calle: string
  numeroExterior: string
  numeroInterior: string
}

export interface DatosRegistro extends DatosDomicilio {
  nombre: string
  segundoNombre: string
  apellidoPaterno: string
  apellidoMaterno: string
  fechaNacimiento: string
  sexo: string
  /** Solo sirve para armar la CURP; no se manda al backend. */
  entidadNacimiento: string
  nacionalidadId: string
  estadoCivil: string
  curp: string
  rfc: string
  correoElectronico: string
  password: string
  confirmarPassword: string
  telefonoMovil: string
  telefonoAlternativo: string
  ocupacionId: string
  empresa: string
  rangoIngresoId: string
}

export type Campo = keyof DatosRegistro
export type CampoDomicilio = keyof DatosDomicilio

/** Los pasos del registro y los campos de cada uno, en el orden en que aparecen. */
export const PASOS_REGISTRO: { titulo: string; campos: Campo[] }[] = [
  {
    titulo: 'Datos personales',
    campos: ['nombre', 'segundoNombre', 'apellidoPaterno', 'apellidoMaterno', 'fechaNacimiento', 'sexo',
      'entidadNacimiento', 'nacionalidadId', 'estadoCivil'],
  },
  { titulo: 'CURP y RFC', campos: ['curp', 'rfc'] },
  {
    titulo: 'Contacto y contraseña',
    campos: ['correoElectronico', 'telefonoMovil', 'telefonoAlternativo', 'password', 'confirmarPassword'],
  },
  { titulo: 'Empleo', campos: ['ocupacionId', 'empresa', 'rangoIngresoId'] },
  {
    titulo: 'Domicilio',
    campos: ['pais', 'codigoPostal', 'colonia', 'municipio', 'estado', 'calle', 'numeroExterior', 'numeroInterior'],
  },
]

/**
 * Lo que el formulario sabe del codigo postal escrito: si hay catalogo, la
 * colonia tiene que ser una de la lista.
 */
export interface ContextoRegistro {
  hoy?: Date
  colonias?: string[] | null
}

type Unidad = 'letra' | 'carácter' | 'dígito'
const PLURAL: Record<Unidad, string> = { letra: 'letras', carácter: 'caracteres', dígito: 'dígitos' }

/** "Te falta 1 letra" / "Te faltan 3 caracteres" */
const faltan = (cuantos: number, unidad: Unidad): string =>
  cuantos === 1 ? `Te falta 1 ${unidad}` : `Te faltan ${cuantos} ${PLURAL[unidad]}`

const longitud = (v: string, { min, max }: { min: number; max: number }, unidad: Unidad): string | null => {
  if (v.length < min) return `${faltan(min - v.length, unidad)} (mínimo ${min})`
  if (v.length > max) return `Máximo ${max} ${PLURAL[unidad]} (llevas ${v.length})`
  return null
}

const nombrePropio = (valor: string, que: string, limites: { min: number; max: number }, opcional = false) => {
  const v = valor.trim()
  if (!v) return opcional ? null : `Escribe tu ${que}`
  if (!SOLO_LETRAS.test(v)) return 'Solo letras y espacios, sin números ni símbolos'
  return longitud(v, limites, 'letra')
}

const digitosExactos = (valor: string, cuantos: number, opcional = false): string | null => {
  if (!valor) return opcional ? null : `Escribe los ${cuantos} dígitos`
  if (valor.length < cuantos) return `${faltan(cuantos - valor.length, 'dígito')} (son ${cuantos})`
  return null
}

/** true si la persona ya cumplio 18 años en la fecha "hoy". */
export const esMayorDeEdad = (fechaNacimiento: string, hoy: Date = new Date()): boolean => {
  const [a, m, d] = fechaNacimiento.split('-').map(Number)
  if (!a || !m || !d) return false
  const cumple18 = new Date(a + 18, m - 1, d)
  return cumple18 <= hoy
}

const validarFecha = (fecha: string, hoy: Date): string | null => {
  if (!fecha) return 'Elige tu fecha de nacimiento'
  if (new Date(fecha) > hoy) return 'No puede ser una fecha futura'
  if (!esMayorDeEdad(fecha, hoy)) return 'Debes ser mayor de edad (18 años o más)'
  return null
}

const validarCurp = (d: DatosRegistro): string | null => {
  const v = d.curp.trim().toUpperCase()
  if (!v) return 'Escribe tu CURP'
  if (v.length < 18) return `${faltan(18 - v.length, 'carácter')} (son 18)`
  if (!esCurpValida(v)) return 'La CURP no tiene un formato válido'
  return curpCoincide(v, d)
}

const validarRfc = (d: DatosRegistro): string | null => {
  const v = d.rfc.trim().toUpperCase()
  if (!v) return 'Escribe tu RFC'
  if (v.length < 12) return `${faltan(12 - v.length, 'carácter')} (son 12 o 13)`
  if (!RFC.test(v)) return 'El RFC no tiene un formato válido'
  return rfcCoincide(v, d)
}

/** Formato del correo, con el detalle de lo que falta. */
export const validarCorreo = (valor: string): string | null => {
  const v = valor.trim()
  if (!v) return 'Escribe tu correo'
  if (v.length > LIMITES.correo) return `Máximo ${LIMITES.correo} caracteres`
  const arroba = v.indexOf('@')
  if (arroba < 0) return 'Falta la @ y el dominio, por ejemplo nombre@gmail.com'
  if (arroba === 0) return 'Falta tu usuario antes de la @'
  const dominio = v.slice(arroba + 1)
  if (!dominio) return 'Falta el dominio después de la @, por ejemplo gmail.com'
  if (!dominio.includes('.')) return 'Falta la terminación del dominio (.com, .mx…)'
  return CORREO.test(v) ? null : 'El correo no es válido'
}

export const validarPassword = (valor: string): string | null =>
  valor ? longitud(valor, LIMITES.password, 'carácter') : 'Escribe una contraseña'

export const validarTelefono = (valor: string, opcional = false): string | null => digitosExactos(valor, 10, opcional)

const validarColonia = (valor: string, colonias: string[] | null | undefined): string | null => {
  if (!valor.trim()) return colonias ? 'Elige tu colonia' : 'Escribe tu colonia'
  if (colonias && !colonias.includes(valor)) return 'Elige una colonia de la lista'
  return null
}

const obligatorio = (valor: string, mensaje: string): string | null => (valor.trim() ? null : mensaje)

type ReglaDomicilio = (d: DatosDomicilio, c: Required<ContextoRegistro>) => string | null
type Regla = (d: DatosRegistro, c: Required<ContextoRegistro>) => string | null

const REGLAS_DOMICILIO: Record<CampoDomicilio, ReglaDomicilio> = {
  pais: (d) => obligatorio(d.pais, 'Escribe el país'),
  codigoPostal: (d) => (d.codigoPostal ? longitud(d.codigoPostal, LIMITES.codigoPostal, 'dígito') : 'Escribe tu código postal'),
  colonia: (d, c) => validarColonia(d.colonia, c.colonias),
  municipio: (d) => obligatorio(d.municipio, 'Escribe el municipio o alcaldía'),
  estado: (d) => obligatorio(d.estado, 'Escribe el estado'),
  calle: (d) => (d.calle.trim() ? longitud(d.calle.trim(), LIMITES.calle, 'carácter') : 'Escribe la calle'),
  numeroExterior: (d) => obligatorio(d.numeroExterior, 'Obligatorio'),
  numeroInterior: () => null,
}

const REGLAS: Record<Campo, Regla> = {
  ...REGLAS_DOMICILIO,
  nombre: (d) => nombrePropio(d.nombre, 'nombre', LIMITES.nombre),
  segundoNombre: (d) => nombrePropio(d.segundoNombre, 'segundo nombre', LIMITES.nombre, true),
  apellidoPaterno: (d) => nombrePropio(d.apellidoPaterno, 'apellido paterno', LIMITES.apellido),
  apellidoMaterno: (d) => nombrePropio(d.apellidoMaterno, 'apellido materno', LIMITES.apellido),
  fechaNacimiento: (d, c) => validarFecha(d.fechaNacimiento, c.hoy),
  sexo: (d) => (d.sexo === 'M' || d.sexo === 'F' ? null : 'Elige una opción'),
  entidadNacimiento: (d) => obligatorio(d.entidadNacimiento, 'Elige dónde naciste'),
  nacionalidadId: (d) => obligatorio(d.nacionalidadId, 'Elige tu nacionalidad'),
  estadoCivil: (d) => obligatorio(d.estadoCivil, 'Elige tu estado civil'),
  curp: (d) => validarCurp(d),
  rfc: (d) => validarRfc(d),
  correoElectronico: (d) => validarCorreo(d.correoElectronico),
  password: (d) => validarPassword(d.password),
  confirmarPassword: (d) => (d.confirmarPassword === d.password ? null : 'Las contraseñas no coinciden'),
  telefonoMovil: (d) => validarTelefono(d.telefonoMovil),
  telefonoAlternativo: (d) => validarTelefono(d.telefonoAlternativo, true),
  ocupacionId: (d) => obligatorio(d.ocupacionId, 'Elige tu ocupación'),
  empresa: (d) => obligatorio(d.empresa, 'Escribe la empresa donde trabajas'),
  rangoIngresoId: (d) => obligatorio(d.rangoIngresoId, 'Elige tu rango de ingreso'),
}

const completar = (c: ContextoRegistro): Required<ContextoRegistro> => ({
  hoy: c.hoy ?? new Date(),
  colonias: c.colonias ?? null,
})

/** El mensaje de error de un campo, o null si esta bien. */
export const validarCampo = (campo: Campo, d: DatosRegistro, contexto: ContextoRegistro = {}): string | null =>
  REGLAS[campo](d, completar(contexto))

export const validarRegistro = (d: DatosRegistro, contexto: ContextoRegistro = {}): Errores => {
  const c = completar(contexto)
  const e: Errores = {}
  for (const campo of Object.keys(REGLAS) as Campo[]) {
    const mensaje = REGLAS[campo](d, c)
    if (mensaje) e[campo] = mensaje
  }
  return e
}

/** Solo el domicilio (el perfil lo edita por separado). */
export const validarDomicilio = (d: DatosDomicilio, colonias: string[] | null): Errores => {
  const c = completar({ colonias })
  const e: Errores = {}
  for (const campo of Object.keys(REGLAS_DOMICILIO) as CampoDomicilio[]) {
    const mensaje = REGLAS_DOMICILIO[campo](d, c)
    if (mensaje) e[campo] = mensaje
  }
  return e
}

/** Como lo compara el backend: sin acentos, mayusculas ni espacios de sobra. */
export const normalizar = (texto: string): string =>
  texto.normalize('NFD').replace(/\p{M}/gu, '').trim().replace(/\s+/g, ' ').toLowerCase()

/** Los domicilios en Mexico se revisan contra el catalogo de Correos de Mexico. */
export const esMexico = (pais: string): boolean =>
  ['mexico', 'estados unidos mexicanos', 'mx'].includes(normalizar(pais))

const opcional = (v: string) => (v.trim() ? v.trim() : null)

/** El domicilio como lo esperan POST /clientes y PUT /perfil/domicilio. */
export const cuerpoDomicilio = (d: DatosDomicilio) => ({
  calle: d.calle.trim(),
  numeroExterior: d.numeroExterior.trim(),
  numeroInterior: opcional(d.numeroInterior),
  colonia: d.colonia.trim(),
  municipio: d.municipio.trim(),
  estado: d.estado.trim(),
  codigoPostal: d.codigoPostal,
  pais: d.pais.trim(),
})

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
  ocupacionId: Number(d.ocupacionId),
  empresa: d.empresa.trim(),
  rangoIngresoId: Number(d.rangoIngresoId),
  domicilio: cuerpoDomicilio(d),
})
