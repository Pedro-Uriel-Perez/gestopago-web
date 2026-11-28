/**
 * Modelos de las respuestas JSON del backend y la logica que depende solo de
 * ellos (sin React), para poder probarla aparte.
 */

type Json = Record<string, unknown>

const numero = (valor: unknown): number => {
  if (typeof valor === 'number') return valor
  const n = Number(valor)
  return Number.isFinite(n) ? n : 0
}
/** Solo textos, numeros y booleanos se vuelven texto; cualquier otra cosa cuenta como vacio. */
const texto = (valor: unknown, porDefecto = ''): string => {
  if (typeof valor === 'string') return valor
  if (typeof valor === 'number' || typeof valor === 'boolean') return String(valor)
  return porDefecto
}
const textoOpcional = (valor: unknown): string | null => texto(valor) || null
const fecha = (valor: unknown): Date | null => {
  const t = texto(valor)
  if (!t) return null
  const f = new Date(t)
  return Number.isNaN(f.getTime()) ? null : f
}

// ---------- Cuenta y cliente ----------

export interface Cuenta {
  id: number
  numeroCuenta: string
  estatus: string
  saldoActual: number
}

export const leerCuenta = (j: Json): Cuenta => ({
  id: numero(j.id),
  numeroCuenta: texto(j.numeroCuenta),
  estatus: texto(j.estatus),
  saldoActual: numero(j.saldoActual),
})

/** "•••• 4821": nunca se muestra el numero de cuenta completo en listas. */
export const numeroOculto = (numeroCuenta: string): string =>
  numeroCuenta.length > 4 ? `•••• ${numeroCuenta.slice(-4)}` : numeroCuenta

export interface Domicilio {
  calle: string
  numeroExterior: string
  numeroInterior: string | null
  colonia: string
  municipio: string
  estado: string
  codigoPostal: string
  pais: string
}

export const resumenDomicilio = (d: Domicilio): string => {
  const interior = d.numeroInterior ? ' int. ' + d.numeroInterior : ''
  return `${d.calle} ${d.numeroExterior}${interior}, ${d.colonia}, ${d.municipio}, ${d.estado}, CP ${d.codigoPostal}`
}

export interface Cliente {
  id: number
  nombre: string
  segundoNombre: string | null
  apellidoPaterno: string
  apellidoMaterno: string
  correoElectronico: string
  telefonoMovil: string
  telefonoAlternativo: string | null
  curp: string
  rfc: string
  nacionalidad: string | null
  ocupacionId: number | null
  ocupacion: string
  empresa: string
  rangoIngresoId: number | null
  rangoIngreso: string | null
  domicilio: Domicilio | null
  cuenta: Cuenta | null
}

export const leerCliente = (j: Json): Cliente => {
  const d = j.domicilio as Json | null
  return {
    id: numero(j.id),
    nombre: texto(j.nombre),
    segundoNombre: textoOpcional(j.segundoNombre),
    apellidoPaterno: texto(j.apellidoPaterno),
    apellidoMaterno: texto(j.apellidoMaterno),
    correoElectronico: texto(j.correoElectronico),
    telefonoMovil: texto(j.telefonoMovil),
    telefonoAlternativo: textoOpcional(j.telefonoAlternativo),
    curp: texto(j.curp),
    rfc: texto(j.rfc),
    nacionalidad: textoOpcional(j.nacionalidad),
    ocupacionId: j.ocupacionId == null ? null : numero(j.ocupacionId),
    ocupacion: texto(j.ocupacion),
    empresa: texto(j.empresa),
    rangoIngresoId: j.rangoIngresoId == null ? null : numero(j.rangoIngresoId),
    rangoIngreso: textoOpcional(j.rangoIngreso),
    domicilio: d
      ? {
          calle: texto(d.calle),
          numeroExterior: texto(d.numeroExterior),
          numeroInterior: textoOpcional(d.numeroInterior),
          colonia: texto(d.colonia),
          municipio: texto(d.municipio),
          estado: texto(d.estado),
          codigoPostal: texto(d.codigoPostal),
          pais: texto(d.pais),
        }
      : null,
    cuenta: j.cuenta ? leerCuenta(j.cuenta as Json) : null,
  }
}

export const nombreCompleto = (c: Cliente): string =>
  [c.nombre, c.segundoNombre, c.apellidoPaterno, c.apellidoMaterno].filter(Boolean).join(' ')

// ---------- Movimientos de saldo ----------

/**
 * En el backend "monto" es el saldo que quedo DESPUES del movimiento, no el
 * importe; el importe se calcula contra el registro anterior.
 */
export interface Movimiento {
  id: number
  saldoResultante: number
  tipoMovimiento: string
  fecha: Date | null
  descripcion: string
  importe: number
}

/** Recibe la lista del mas reciente al mas antiguo, como la da el backend. */
export const movimientosConImportes = (lista: Json[]): Movimiento[] => {
  const base = lista.map((m) => ({
    id: numero(m.id),
    saldoResultante: numero(m.monto),
    tipoMovimiento: texto(m.tipoMovimiento),
    fecha: fecha(m.fechaMovimiento),
    descripcion: texto(m.descripcion),
  }))
  return base.map((m, i) => ({
    ...m,
    importe: m.saldoResultante - (i + 1 < base.length ? base[i + 1].saldoResultante : 0),
  }))
}

const TITULOS_MOVIMIENTO: Record<string, string> = {
  COMPRA: 'Compra',
  APERTURA: 'Apertura de cuenta',
  DEPOSITO: 'Depósito',
  RETIRO: 'Retiro',
  AJUSTE: 'Ajuste',
}
export const tituloMovimiento = (tipo: string): string => TITULOS_MOVIMIENTO[tipo] ?? tipo

// ---------- Catalogo ----------

export interface Producto {
  idProducto: number
  nombreProducto: string
  nombreServicio: string
  idCatTipoServicio: number | null
  tipoFront: number | null
  precio: string | null
  descripcion: string | null
  categoria: string
  logoUrl: string | null
  imagenReferenciaUrl: string | null
  permiteValidarReferencia: boolean
}

export const leerProducto = (j: Json): Producto => ({
  idProducto: numero(j.idProducto),
  nombreProducto: texto(j.nombreProducto),
  nombreServicio: texto(j.nombreServicio),
  idCatTipoServicio: j.idCatTipoServicio == null ? null : numero(j.idCatTipoServicio),
  tipoFront: j.tipoFront == null ? null : numero(j.tipoFront),
  precio: textoOpcional(j.precio),
  descripcion: textoOpcional(j.descripcion),
  categoria: texto(j.categoria, 'Otros'),
  logoUrl: textoOpcional(j.logoUrl),
  imagenReferenciaUrl: textoOpcional(j.imagenReferenciaUrl),
  permiteValidarReferencia: j.permiteValidarReferencia === true,
})

/** tipoFront 2 = pago de servicio: el monto lo pone el cliente y lleva referencia. */
export const esPagoDeServicio = (p: Producto): boolean => p.tipoFront === 2

/** Solo los tipoFront 1 y 2 se compran; los demas son operaciones auxiliares. */
export const seVende = (p: Producto): boolean => p.tipoFront === 1 || p.tipoFront === 2

/** Mismas reglas que el backend: los tipos 10 y 11 y los pagos de servicio no llevan telefono. */
export const pideTelefono = (p: Producto): boolean =>
  !esPagoDeServicio(p) && p.idCatTipoServicio !== 10 && p.idCatTipoServicio !== 11

/** Precio fijo del producto; null si el monto es libre (pago de servicio). */
export const precioFijo = (p: Producto): number | null => {
  if (esPagoDeServicio(p) || p.precio === null) return null
  const n = Number(p.precio)
  return Number.isFinite(n) ? n : null
}

// ---------- Pagos ----------

export type EstadoPago = 'EXITOSO' | 'RECHAZADO' | 'PENDIENTE'

export const ETIQUETA_ESTADO: Record<EstadoPago, string> = {
  EXITOSO: 'Exitoso',
  RECHAZADO: 'Rechazado',
  PENDIENTE: 'Pendiente',
}

export const leerEstado = (valor: unknown): EstadoPago =>
  valor === 'EXITOSO' || valor === 'RECHAZADO' ? valor : 'PENDIENTE'

/**
 * Un pago del historial, que tambien es su comprobante (ticket): lo que se le
 * mando a GestoPago (upc, hora local, dispositivo, unidad) y lo que respondio.
 */
export interface Pago {
  id: number
  operacionId: string | null
  concepto: string
  nombreProducto: string
  nombreServicio: string
  logoUrl: string | null
  telefono: string | null
  referencia: string | null
  monto: number
  comision: string | null
  estado: EstadoPago
  idTransaccion: string | null
  numeroAutorizacion: string | null
  codigoRespuesta: string | null
  mensaje: string | null
  fecha: Date | null
  upc: string | null
  horaLocal: string | null
  dispositivo: string | null
  unidad: string | null
  codigoCanje: string | null
  leyenda: string | null
  /** Solo en el detalle: cuenta enmascarada y titular. */
  cuenta: string | null
  cliente: string | null
}

export const leerPago = (j: Json): Pago => ({
  id: numero(j.id),
  operacionId: textoOpcional(j.operacionId),
  concepto: texto(j.concepto) || texto(j.nombreProducto),
  nombreProducto: texto(j.nombreProducto),
  nombreServicio: texto(j.nombreServicio),
  logoUrl: textoOpcional(j.logoUrl),
  telefono: textoOpcional(j.telefono),
  referencia: textoOpcional(j.referencia),
  monto: numero(j.monto),
  comision: textoOpcional(j.comision),
  estado: leerEstado(j.estado),
  idTransaccion: textoOpcional(j.idTransaccion),
  numeroAutorizacion: textoOpcional(j.numeroAutorizacion),
  codigoRespuesta: textoOpcional(j.codigoRespuesta),
  mensaje: textoOpcional(j.mensaje),
  fecha: fecha(j.fecha),
  upc: textoOpcional(j.upc),
  horaLocal: textoOpcional(j.horaLocal),
  dispositivo: textoOpcional(j.dispositivo),
  unidad: textoOpcional(j.unidad),
  codigoCanje: textoOpcional(j.codigoCanje),
  leyenda: textoOpcional(j.leyenda),
  cuenta: textoOpcional(j.cuenta),
  cliente: textoOpcional(j.cliente),
})

export interface CompraResultado {
  estado: EstadoPago
  numeroAutorizacion: string
  idTransaccion: string
  saldoRestante: string
  mensaje: string
  pagoId: number | null
  /** El ticket del pago; null solo si el backend no lo mando. */
  comprobante: Pago | null
}

/**
 * Respuesta de POST /compras/confirmar: 200 EXITOSO o RECHAZADO, 202
 * PENDIENTE, siempre con comprobante. Si no viniera "estado", solo cuenta
 * como exitoso con numero de autorizacion: nunca se muestra un exito sin
 * confirmacion del proveedor.
 */
export const leerResultado = (j: Json): CompraResultado => {
  const autorizacion = texto(j.numeroAutorizacion)
  const estado = j.estado === undefined || j.estado === null ? null : leerEstado(j.estado)
  return {
    estado: estado ?? (autorizacion && autorizacion !== '-1' ? 'EXITOSO' : 'PENDIENTE'),
    numeroAutorizacion: autorizacion,
    idTransaccion: texto(j.idTransaccion),
    saldoRestante: texto(j.saldoRestante),
    mensaje: texto(j.mensaje),
    pagoId: j.pagoId == null ? null : numero(j.pagoId),
    comprobante: j.comprobante ? leerPago(j.comprobante as Json) : null,
  }
}

/** Rechazo antes de llegar a GestoPago (ej. saldo insuficiente al confirmar): no hay ticket. */
export const resultadoRechazado = (mensaje: string): CompraResultado => ({
  estado: 'RECHAZADO',
  numeroAutorizacion: '',
  idTransaccion: '',
  saldoRestante: '',
  mensaje,
  pagoId: null,
  comprobante: null,
})

/** "20261120183503" -> "20/11/2026 18:35:03" (la hora local que se envio a GestoPago). */
export const horaLocalLegible = (horaLocal: string | null): string | null => {
  const partes = horaLocal ? /^(\d{4})(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})$/.exec(horaLocal) : null
  if (!partes) return horaLocal
  const [, a, m, d, h, mi, se] = partes
  return `${d}/${m}/${a} ${h}:${mi}:${se}`
}

/** A quien se le pago: la referencia del recibo o el telefono recargado. */
export const destinoDePago = (p: Pago): string => p.referencia ?? p.telefono ?? ''

// ---------- Referencias ----------

export type EstadoReferencia = 'VALIDA' | 'INVALIDA' | 'NO_VERIFICABLE'

export interface ReferenciaVerificada {
  estado: EstadoReferencia
  mensaje: string
  saldoPendiente: number | null
}

export const leerReferencia = (j: Json): ReferenciaVerificada => ({
  estado: j.estado === 'VALIDA' || j.estado === 'NO_VERIFICABLE' ? j.estado : 'INVALIDA',
  mensaje: texto(j.mensaje),
  saldoPendiente: j.saldoPendiente == null ? null : numero(j.saldoPendiente),
})

/** Se puede pagar si GestoPago la valido o si el servicio no tiene validacion en linea. */
export const permiteContinuar = (r: ReferenciaVerificada): boolean => r.estado !== 'INVALIDA'

// ---------- Sesiones ----------

export interface SesionActiva {
  dispositivo: string
  fechaInicio: Date | null
  actual: boolean
}

export const leerSesion = (j: Json): SesionActiva => ({
  dispositivo: texto(j.dispositivo),
  fechaInicio: fecha(j.fechaInicio),
  actual: j.actual === true,
})

// ---------- Inicio de sesion en dos pasos ----------

/**
 * Respuesta de POST /login: CODIGO_2FA (falta el codigo de la app),
 * CONFIGURAR_2FA (primera vez: trae el QR para conectar la app) o LISTO.
 */
export interface PasoLogin {
  paso: 'CODIGO_2FA' | 'CONFIGURAR_2FA' | 'LISTO'
  tokenTemporal: string
  qr: string | null
  secreto: string | null
  uriOtpauth: string | null
}

export const leerPasoLogin = (j: Json): PasoLogin => ({
  paso: j.paso === 'CONFIGURAR_2FA' || j.paso === 'LISTO' ? j.paso : 'CODIGO_2FA',
  tokenTemporal: texto(j.tokenTemporal),
  qr: textoOpcional(j.qr),
  secreto: textoOpcional(j.secreto),
  uriOtpauth: textoOpcional(j.uriOtpauth),
})

/** "JBSWY3DPEHPK3PXP" -> "JBSW Y3DP EHPK 3PXP" para escribirla a mano. */
export const secretoLegible = (secreto: string): string => secreto.replace(/(.{4})(?=.)/g, '$1 ')

export interface Nacionalidad {
  id: number
  nombre: string
}

// ---------- Catalogos del registro ----------

export interface Ocupacion {
  id: number
  nombre: string
}

export interface RangoIngreso {
  id: number
  descripcion: string
}

export interface Colonia {
  nombre: string
  tipo: string | null
}

/** GET /catalogos/codigos-postales/{cp}: estado, municipio y colonias del CP. */
export interface CodigoPostalInfo {
  codigoPostal: string
  estado: string
  municipio: string
  colonias: Colonia[]
}

export const leerCodigoPostal = (j: Json): CodigoPostalInfo => ({
  codigoPostal: texto(j.codigoPostal),
  estado: texto(j.estado),
  municipio: texto(j.municipio),
  colonias: Array.isArray(j.colonias)
    ? (j.colonias as Json[]).map((c) => ({ nombre: texto(c.nombre), tipo: textoOpcional(c.tipo) }))
    : [],
})

export interface CorreoVerificado {
  valido: boolean
  mensaje: string
}
