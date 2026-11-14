import {
  leerCliente,
  leerPago,
  leerProducto,
  leerReferencia,
  leerResultado,
  leerSesion,
  movimientosConImportes,
  seVende,
  type Cliente,
  type CompraResultado,
  type Movimiento,
  type Nacionalidad,
  type Pago,
  type Producto,
  type ReferenciaVerificada,
  type SesionActiva,
} from '../modelos'
import { peticion, sesion } from './cliente'

type Json = Record<string, unknown>

/** Todas las llamadas al backend de GestoPago, una funcion por endpoint. */
export const api = {
  // ---- Sesion ----

  /** dispositivo WEB: el backend mantiene una sesion por dispositivo (web y movil a la vez). */
  async iniciarSesion(correoElectronico: string, password: string) {
    const json = await peticion<{ jwt: string }>('/login', {
      metodo: 'POST',
      cuerpo: { correoElectronico, password, dispositivo: 'WEB' },
      conToken: false,
    })
    sesion.iniciar(json.jwt)
  },

  async cerrarSesion() {
    const id = sesion.clienteId
    try {
      if (id !== null) await peticion(`/login/${id}/cerrar`, { metodo: 'POST' })
    } finally {
      sesion.cerrar()
    }
  },

  async obtenerSesiones(): Promise<SesionActiva[]> {
    return (await peticion<Json[]>('/login/sesiones')).map(leerSesion)
  },

  // ---- Clientes ----

  async registrarCliente(datos: Json) {
    await peticion('/clientes', { metodo: 'POST', cuerpo: datos, conToken: false })
  },

  async obtenerMiPerfil(): Promise<Cliente> {
    return leerCliente(await peticion<Json>(`/clientes/${sesion.clienteId}`))
  },

  async obtenerNacionalidades(): Promise<Nacionalidad[]> {
    return peticion<Nacionalidad[]>('/nacionalidades', { conToken: false })
  },

  // ---- Cuenta ----

  async obtenerMovimientos(numeroCuenta: string): Promise<Movimiento[]> {
    return movimientosConImportes(await peticion<Json[]>(`/cuentas/${numeroCuenta}/saldos`))
  },

  async depositar(numeroCuenta: string, monto: number) {
    await peticion('/cuentas/depositos', { metodo: 'POST', cuerpo: { numeroCuenta, monto } })
  },

  // ---- Catalogo ----

  /** Solo los productos que se pueden pagar (sin consultas de saldo y otras auxiliares). */
  async obtenerProductos(): Promise<Producto[]> {
    const json = await peticion<{ data?: Json[] }>('/productos')
    return (json.data ?? []).map(leerProducto).filter(seVende)
  },

  // ---- Pagos ----

  async verificarReferencia(idProducto: number, referencia: string): Promise<ReferenciaVerificada> {
    return leerReferencia(
      await peticion<Json>('/compras/verificar-referencia', { metodo: 'POST', cuerpo: { idProducto, referencia } }),
    )
  },

  /** Paso 1: valida la compra y manda el PIN al correo. Regresa el operacionId. */
  async iniciarCompra(datos: {
    numeroCuenta: string
    idProducto: number
    monto: number
    telefono?: string
    referencia?: string
  }): Promise<string> {
    const json = await peticion<{ operacionId: string }>('/compras', { metodo: 'POST', cuerpo: datos })
    return json.operacionId
  },

  /** Paso 2: confirma con el PIN y se hace el cobro. */
  async confirmarCompra(operacionId: string, pin: string): Promise<CompraResultado> {
    return leerResultado(
      await peticion<Json>('/compras/confirmar', {
        metodo: 'POST',
        cuerpo: { operacionId, codigoVerificacion: pin },
      }),
    )
  },

  async obtenerHistorial(): Promise<Pago[]> {
    return (await peticion<Json[]>('/compras')).map(leerPago)
  },

  async obtenerPago(id: number): Promise<Pago> {
    return leerPago(await peticion<Json>(`/compras/${id}`))
  },
}
