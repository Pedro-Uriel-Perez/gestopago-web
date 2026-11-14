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
const texto = (valor: unknown, porDefecto = ''): string =>
  valor === null || valor === undefined ? porDefecto : String(valor)
const textoOpcional = (valor: unknown): string | null =>
  valor === null || valor === undefined || valor === '' ? null : String(valor)
const fecha = (valor: unknown): Date | null => {
  if (!valor) return null
  const f = new Date(String(valor))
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

export const resumenDomicilio = (d: Domicilio): string =>
  `${d.calle} ${d.numeroExterior}${d.numeroInterior ? ` int. ${d.numeroInterior}` : ''}, ` +
  `${d.colonia}, ${d.municipio}, ${d.estado}, CP ${d.codigoPostal}`

export interface Cliente {
  id: number
  nombre: string
  segundoNombre: string | null
  apellidoPaterno: string
  apellidoMaterno: string
  correoElectronico: string
  telefonoMovil: string
  curp: string
  rfc: string
  nacionalidad: string | null
  ocupacion: string
  empresa: string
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
    curp: texto(j.curp),
    rfc: texto(j.rfc),
    nacionalidad: textoOpcional(j.nacionalidad),
    ocupacion: texto(j.ocupacion),
    empresa: texto(j.empresa),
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

export interface CompraResultado {
  estado: EstadoPago
  numeroAutorizacion: string
  idTransaccion: string
  saldoRestante: string
  mensaje: string
  pagoId: number | null
}

/**
 * Respuesta de POST /compras/confirmar. 200 trae autorizacion (exitoso); un
 * 202 no la trae y queda PENDIENTE: nunca se muestra como exito sin
 * confirmacion del proveedor.
 */
export const leerResultado = (j: Json): CompraResultado => {
  const autorizacion = texto(j.numeroAutorizacion)
  return {
    estado: autorizacion ? 'EXITOSO' : 'PENDIENTE',
    numeroAutorizacion: autorizacion,
    idTransaccion: texto(j.idTransaccion),
    saldoRestante: texto(j.saldoRestante),
    mensaje: texto(j.mensaje),
    pagoId: j.pagoId == null ? null : numero(j.pagoId),
  }
}

export const resultadoRechazado = (mensaje: string): CompraResultado => ({
  estado: 'RECHAZADO',
  numeroAutorizacion: '',
  idTransaccion: '',
  saldoRestante: '',
  mensaje,
  pagoId: null,
})

export interface Pago {
  id: number
  nombreProducto: string
  nombreServicio: string
  logoUrl: string | null
  telefono: string | null
  referencia: string | null
  monto: number
  estado: EstadoPago
  idTransaccion: string | null
  numeroAutorizacion: string | null
  mensaje: string | null
  fecha: Date | null
}

export const leerPago = (j: Json): Pago => ({
  id: numero(j.id),
  nombreProducto: texto(j.nombreProducto),
  nombreServicio: texto(j.nombreServicio),
  logoUrl: textoOpcional(j.logoUrl),
  telefono: textoOpcional(j.telefono),
  referencia: textoOpcional(j.referencia),
  monto: numero(j.monto),
  estado: leerEstado(j.estado),
  idTransaccion: textoOpcional(j.idTransaccion),
  numeroAutorizacion: textoOpcional(j.numeroAutorizacion),
  mensaje: textoOpcional(j.mensaje),
  fecha: fecha(j.fecha),
})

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

export const nombreDispositivo = (dispositivo: string): string =>
  dispositivo === 'MOVIL' ? 'la aplicación móvil' : 'la plataforma web'

/** Sesiones de OTRO dispositivo abiertas despues de la mia: las que ameritan aviso. */
export const iniciadasDespuesDeLaMia = (sesiones: SesionActiva[]): SesionActiva[] => {
  const miInicio = sesiones.find((s) => s.actual)?.fechaInicio
  if (!miInicio) return []
  return sesiones.filter((s) => !s.actual && s.fechaInicio !== null && s.fechaInicio > miInicio)
}

export interface Nacionalidad {
  id: number
  nombre: string
}
