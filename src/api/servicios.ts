import {
  leerCliente,
  leerCodigoPostal,
  leerPasoLogin,
  leerPago,
  leerProducto,
  leerReferencia,
  leerResultado,
  leerSesion,
  movimientosConImportes,
  seVende,
  type Cliente,
  type CodigoPostalInfo,
  type CompraResultado,
  type CorreoVerificado,
  type Movimiento,
  type Nacionalidad,
  type Ocupacion,
  type PasoLogin,
  type Pago,
  type Producto,
  type RangoIngreso,
  type ReferenciaVerificada,
  type SesionActiva,
} from '../modelos'
import { peticion, sesion } from './cliente'

type Json = Record<string, unknown>

/** Todas las llamadas al backend de GestoPago, una funcion por endpoint. */
export const api = {
  // ---- Sesion ----

  /**
   * Paso 1: correo y contrasena (dispositivo WEB). Regresa que falta: el
   * codigo de la app o, la primera vez, conectar la app con el QR.
   */
  async iniciarSesion(correoElectronico: string, password: string): Promise<PasoLogin> {
    return leerPasoLogin(
      await peticion<Json>('/login', {
        metodo: 'POST',
        cuerpo: { correoElectronico, password, dispositivo: 'WEB' },
        conToken: false,
      }),
    )
  },

  /** Paso 2: el codigo de 6 digitos de la app de autenticacion. Abre la sesion. */
  async completarInicioSesion(tokenTemporal: string, codigo: string) {
    const json = await peticion<{ jwt: string }>('/login/2fa', {
      metodo: 'POST',
      cuerpo: { tokenTemporal, codigo },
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

  // ---- Catalogos del registro (publicos) ----

  async obtenerOcupaciones(): Promise<Ocupacion[]> {
    return peticion<Ocupacion[]>('/catalogos/ocupaciones', { conToken: false })
  },

  async obtenerRangosIngreso(): Promise<RangoIngreso[]> {
    return peticion<RangoIngreso[]>('/catalogos/rangos-ingreso', { conToken: false })
  },

  /** Estado, municipio y colonias del CP (catalogo de Correos de Mexico). 404 si no existe. */
  async consultarCodigoPostal(codigoPostal: string): Promise<CodigoPostalInfo> {
    return leerCodigoPostal(
      await peticion<Json>(`/catalogos/codigos-postales/${encodeURIComponent(codigoPostal)}`, { conToken: false }),
    )
  },

  /** Revisa que el correo no este registrado y que su dominio exista. */
  async verificarCorreo(correo: string): Promise<CorreoVerificado> {
    return peticion<CorreoVerificado>('/validaciones/correo', { metodo: 'POST', cuerpo: { correo }, conToken: false })
  },

  /** Revisa que la CURP no este registrada. */
  async verificarCurp(valor: string): Promise<CorreoVerificado> {
    return peticion<CorreoVerificado>('/validaciones/curp', { metodo: 'POST', cuerpo: { valor }, conToken: false })
  },

  /** Revisa que el RFC no este registrado. */
  async verificarRfc(valor: string): Promise<CorreoVerificado> {
    return peticion<CorreoVerificado>('/validaciones/rfc', { metodo: 'POST', cuerpo: { valor }, conToken: false })
  },

  // ---- Perfil (siempre el del cliente de la sesion) ----

  async actualizarDomicilio(domicilio: Json): Promise<Cliente> {
    return leerCliente(await peticion<Json>('/perfil/domicilio', { metodo: 'PUT', cuerpo: domicilio }))
  },

  async actualizarEmpleo(empleo: { ocupacionId: number; empresa: string; rangoIngresoId: number }): Promise<Cliente> {
    return leerCliente(await peticion<Json>('/perfil/empleo', { metodo: 'PUT', cuerpo: empleo }))
  },

  async actualizarContacto(contacto: { telefonoMovil: string; telefonoAlternativo: string | null }): Promise<Cliente> {
    return leerCliente(await peticion<Json>('/perfil/contacto', { metodo: 'PUT', cuerpo: contacto }))
  },

  async cambiarCorreo(correoElectronico: string, codigo: string): Promise<Cliente> {
    return leerCliente(await peticion<Json>('/perfil/correo', { metodo: 'PUT', cuerpo: { correoElectronico, codigo } }))
  },

  async cambiarPassword(passwordActual: string, passwordNueva: string, codigo: string) {
    await peticion('/perfil/password', { metodo: 'PUT', cuerpo: { passwordActual, passwordNueva, codigo } })
  },

  // ---- Cuenta ----

  async obtenerMovimientos(numeroCuenta: string): Promise<Movimiento[]> {
    return movimientosConImportes(await peticion<Json[]>(`/cuentas/${numeroCuenta}/saldos`))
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

  /** Paso 2: confirma con el codigo de la app. Exitoso, rechazado (200) o pendiente (202), con comprobante. */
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
