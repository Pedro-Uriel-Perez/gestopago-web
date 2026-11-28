/**
 * Arma la parte de la CURP y del RFC que se calcula con los datos de la
 * persona (reglas de RENAPO y del SAT). La homoclave (los 2 ultimos
 * caracteres de la CURP y los 3 ultimos del RFC) la asigna el gobierno y no
 * se puede calcular: la escribe el cliente.
 */

/** Claves de entidad de nacimiento que usa la CURP. */
export const ENTIDADES: [string, string][] = [
  ['AS', 'Aguascalientes'], ['BC', 'Baja California'], ['BS', 'Baja California Sur'], ['CC', 'Campeche'],
  ['CL', 'Coahuila'], ['CM', 'Colima'], ['CS', 'Chiapas'], ['CH', 'Chihuahua'], ['DF', 'Ciudad de México'],
  ['DG', 'Durango'], ['GT', 'Guanajuato'], ['GR', 'Guerrero'], ['HG', 'Hidalgo'], ['JC', 'Jalisco'],
  ['MC', 'Estado de México'], ['MN', 'Michoacán'], ['MS', 'Morelos'], ['NT', 'Nayarit'], ['NL', 'Nuevo León'],
  ['OC', 'Oaxaca'], ['PL', 'Puebla'], ['QT', 'Querétaro'], ['QR', 'Quintana Roo'], ['SP', 'San Luis Potosí'],
  ['SL', 'Sinaloa'], ['SR', 'Sonora'], ['TC', 'Tabasco'], ['TS', 'Tamaulipas'], ['TL', 'Tlaxcala'],
  ['VZ', 'Veracruz'], ['YN', 'Yucatán'], ['ZS', 'Zacatecas'], ['NE', 'Nací en el extranjero'],
]

/** Palabras que no cuentan en nombres y apellidos compuestos ("de la Cruz" -> "Cruz"). */
const PARTICULAS = new Set(['DA', 'DAS', 'DE', 'DEL', 'DER', 'DI', 'DIE', 'DD', 'EL', 'LA', 'LOS', 'LAS', 'LE', 'LES',
  'MAC', 'MC', 'VAN', 'VON', 'Y'])

/** Si el primer nombre es uno de estos y hay otro, se usa el segundo. */
const NOMBRES_COMUNES = new Set(['MARIA', 'MA', 'JOSE', 'J'])

/** Combinaciones que RENAPO cambia por otra (la segunda letra pasa a X). */
const ALTISONANTES = new Set(('BACA BAKA BUEI BUEY CACA CACO CAGA CAGO CAKA CAKO COGE COGI COJA COJE COJI COJO COLA ' +
  'CULO FALO FETO GETA GUEI GUEY JETA JOTO KACA KACO KAGA KAGO KAKA KAKO KOGE KOGI KOJA KOJE KOJI KOJO KOLA KULO ' +
  'LILO LOCA LOCO LOKA LOKO MAME MAMO MEAR MEAS MEON MIAR MION MOCO MOKO MULA MULO NACA NACO PEDA PEDO PENE PIPI ' +
  'PITO POPO PUTA PUTO QULO RATA ROBA ROBE ROBO RUIN SENO TETA VACA VAGA VAGO VAKA VUEI VUEY WUEI WUEY').split(' '))

export interface DatosIdentidad {
  nombre: string
  segundoNombre: string
  apellidoPaterno: string
  apellidoMaterno: string
  /** yyyy-mm-dd */
  fechaNacimiento: string
  /** M (masculino) o F (femenino), como en el formulario. */
  sexo: string
  /** Clave de ENTIDADES. */
  entidadNacimiento: string
}

const palabras = (texto: string): string[] =>
  texto
    .toUpperCase()
    .replace(/Ñ/g, 'X')
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/[^A-Z ]/g, ' ')
    .split(/\s+/)
    .filter((p) => p && !PARTICULAS.has(p))

const primeraPalabra = (texto: string): string => palabras(texto)[0] ?? ''

const nombreQueCuenta = (nombre: string, segundoNombre: string): string => {
  const todas = palabras(`${nombre} ${segundoNombre}`)
  return todas.length > 1 && NOMBRES_COMUNES.has(todas[0]) ? todas[1] : todas[0] ?? ''
}

const vocalInterna = (palabra: string): string => /[AEIOU]/.exec(palabra.slice(1))?.[0] ?? 'X'
const consonanteInterna = (palabra: string): string => /[B-DF-HJ-NP-TV-Z]/.exec(palabra.slice(1))?.[0] ?? 'X'

/** "2002-05-10" -> "020510" */
export const fechaCorta = (fecha: string): string | null => {
  const partes = /^(\d{4})-(\d{2})-(\d{2})$/.exec(fecha)
  return partes ? partes[1].slice(2) + partes[2] + partes[3] : null
}

/** Las 4 letras iniciales (iguales en CURP y RFC). null si faltan datos. */
const letrasIniciales = (d: DatosIdentidad): string | null => {
  const paterno = primeraPalabra(d.apellidoPaterno)
  const materno = primeraPalabra(d.apellidoMaterno)
  const nombre = nombreQueCuenta(d.nombre, d.segundoNombre)
  if (!paterno || !nombre) return null
  const letras = paterno[0] + vocalInterna(paterno) + (materno[0] ?? 'X') + nombre[0]
  return ALTISONANTES.has(letras) ? `${letras[0]}X${letras.slice(2)}` : letras
}

/** Los primeros 16 caracteres de la CURP, o null si todavia faltan datos. */
export const inicioCurp = (d: DatosIdentidad): string | null => {
  const letras = letrasIniciales(d)
  const fecha = fechaCorta(d.fechaNacimiento)
  if (!letras || !fecha || !d.entidadNacimiento) return null
  const paterno = primeraPalabra(d.apellidoPaterno)
  const materno = primeraPalabra(d.apellidoMaterno)
  const nombre = nombreQueCuenta(d.nombre, d.segundoNombre)
  const sexo = d.sexo === 'F' ? 'M' : 'H'
  const consonantes = consonanteInterna(paterno) + (materno ? consonanteInterna(materno) : 'X') + consonanteInterna(nombre)
  return letras + fecha + sexo + d.entidadNacimiento + consonantes
}

/** Los primeros 10 caracteres del RFC, o null si todavia faltan datos. */
export const inicioRfc = (d: DatosIdentidad): string | null => {
  const letras = letrasIniciales(d)
  const fecha = fechaCorta(d.fechaNacimiento)
  return letras && fecha ? letras + fecha : null
}

/**
 * Pone la parte calculada al inicio y conserva lo que el cliente ya habia
 * escrito despues (la homoclave), por si regreso a corregir su nombre.
 */
export const completarCon = (actual: string, inicio: string | null): string => {
  if (!inicio) return actual
  return inicio + actual.slice(inicio.length)
}

/** Revisa que la CURP coincida con la fecha, el sexo y la entidad que escribio. */
export const curpCoincide = (curp: string, d: DatosIdentidad): string | null => {
  const fecha = fechaCorta(d.fechaNacimiento)
  if (fecha && curp.slice(4, 10) !== fecha) return 'La fecha de tu CURP no coincide con tu fecha de nacimiento'
  if (curp[10] !== (d.sexo === 'F' ? 'M' : 'H')) return 'El sexo de tu CURP no coincide con el que elegiste'
  if (d.entidadNacimiento && curp.slice(11, 13) !== d.entidadNacimiento) {
    return 'La entidad de tu CURP no coincide con tu lugar de nacimiento'
  }
  return null
}

/** Revisa que el RFC tenga la misma fecha de nacimiento. */
export const rfcCoincide = (rfc: string, d: DatosIdentidad): string | null => {
  const fecha = fechaCorta(d.fechaNacimiento)
  const posicion = rfc.length === 13 ? 4 : 3
  if (fecha && rfc.slice(posicion, posicion + 6) !== fecha) return 'La fecha de tu RFC no coincide con tu fecha de nacimiento'
  return null
}
