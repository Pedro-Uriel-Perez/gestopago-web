import { API_URL, TIEMPO_MAXIMO_MS } from '../config'

/** Error que se le puede mostrar al usuario tal cual. */
export class ApiError extends Error {
  readonly status: number | null
  /** true solo cuando el backend dijo que el token ya no es valido. */
  readonly sesionExpirada: boolean

  constructor(mensaje: string, status: number | null = null, sesionExpirada = false) {
    super(mensaje)
    this.name = 'ApiError'
    this.status = status
    this.sesionExpirada = sesionExpirada
  }

  /**
   * 409 al confirmar = se rechazo antes de llegar a GestoPago (saldo
   * insuficiente). Los rechazos de GestoPago llegan como 200 con estado.
   */
  get operacionRechazada(): boolean {
    return this.status === 409
  }
}

// ---------- Sesion ----------
//
// El JWT se guarda en sessionStorage: sobrevive a recargar la pagina pero se
// borra al cerrar la pestaña, y no se comparte entre pestañas. El backend
// ademas cierra la sesion a los 5 minutos sin actividad.

const CLAVE_TOKEN = 'gestopago.token'
const escuchasDeExpiracion = new Set<(motivo: string) => void>()

export const sesion = {
  get token(): string | null {
    return sessionStorage.getItem(CLAVE_TOKEN)
  },
  get clienteId(): number | null {
    const token = this.token
    return token ? clienteIdDelJwt(token) : null
  },
  iniciar(token: string) {
    sessionStorage.setItem(CLAVE_TOKEN, token)
  },
  cerrar() {
    sessionStorage.removeItem(CLAVE_TOKEN)
  },
  /** Avisa cuando el backend rechaza el token (para regresar al login con el motivo). */
  alExpirar(escucha: (motivo: string) => void): () => void {
    escuchasDeExpiracion.add(escucha)
    return () => escuchasDeExpiracion.delete(escucha)
  },
}

/** El backend pone el id del cliente en el "sub" del JWT. */
export const clienteIdDelJwt = (jwt: string): number | null => {
  const partes = jwt.split('.')
  if (partes.length !== 3) return null
  try {
    const base64 = partes[1].replace(/-/g, '+').replace(/_/g, '/')
    const claims = JSON.parse(atob(base64.padEnd(Math.ceil(base64.length / 4) * 4, '='))) as { sub?: string }
    const id = Number(claims.sub)
    return Number.isInteger(id) ? id : null
  } catch {
    return null
  }
}

// ---------- Peticiones ----------

/**
 * Los errores del backend llegan como {codigo, mensaje}. Los de validacion
 * traen "Datos no validos{campo=mensaje, ...}"; de esos se muestran solo los
 * mensajes, uno por linea.
 */
export const mensajeDeError = (cuerpo: unknown, status: number): string => {
  const mensaje = typeof cuerpo === 'object' && cuerpo !== null ? (cuerpo as { mensaje?: unknown }).mensaje : null
  if (typeof mensaje !== 'string' || mensaje === '') return `Ocurrió un error (${status}). Intenta de nuevo.`
  const validacion = /^Datos no validos\{(.*)\}$/.exec(mensaje)
  if (validacion) {
    return validacion[1]
      .split(/, (?=\w+=)/)
      .map((par) => par.slice(par.indexOf('=') + 1))
      .join('\n')
  }
  return mensaje
}

/**
 * El backend dice por que se cerro la sesion: otro inicio de sesion (solo se
 * permite una a la vez), inactividad o simplemente vencio.
 */
export const motivoDeCierre = (mensaje: string): string => {
  if (mensaje.includes('otro dispositivo')) {
    return 'Se inició sesión con tu cuenta en otro dispositivo, por eso se cerró aquí. Solo puede haber una sesión a la vez.'
  }
  if (mensaje.includes('inactividad')) return 'Tu sesión se cerró por inactividad. Inicia sesión de nuevo.'
  return 'Tu sesión expiró. Inicia sesión de nuevo.'
}

interface Opciones {
  metodo?: 'GET' | 'POST' | 'PUT'
  cuerpo?: unknown
  conToken?: boolean
}

export async function peticion<T = unknown>(ruta: string, { metodo = 'GET', cuerpo, conToken = true }: Opciones = {}) {
  const encabezados: Record<string, string> = { Accept: 'application/json' }
  if (cuerpo !== undefined) encabezados['Content-Type'] = 'application/json'
  const token = sesion.token
  if (conToken && token) encabezados.Authorization = `Bearer ${token}`

  const controlador = new AbortController()
  const temporizador = setTimeout(() => controlador.abort(), TIEMPO_MAXIMO_MS)
  let respuesta: Response
  try {
    respuesta = await fetch(`${API_URL}${ruta}`, {
      method: metodo,
      headers: encabezados,
      body: cuerpo === undefined ? undefined : JSON.stringify(cuerpo),
      signal: controlador.signal,
    })
  } catch (e) {
    if (e instanceof DOMException && e.name === 'AbortError') {
      throw new ApiError('El servidor tardó demasiado en responder. Intenta de nuevo.')
    }
    throw new ApiError('No se pudo conectar con el servidor. Revisa tu conexión.')
  } finally {
    clearTimeout(temporizador)
  }

  const textoRespuesta = await respuesta.text()
  const json: unknown = textoRespuesta ? JSON.parse(textoRespuesta) : null
  if (respuesta.ok) return json as T

  const mensaje = typeof json === 'object' && json !== null ? String((json as { mensaje?: unknown }).mensaje ?? '') : ''
  // 401 tambien llega por contrasena o PIN incorrectos; solo "Token invalido"
  // significa que la sesion ya no sirve.
  if (respuesta.status === 401 && mensaje.startsWith('Token invalido')) {
    sesion.cerrar()
    const motivo = motivoDeCierre(mensaje)
    escuchasDeExpiracion.forEach((escucha) => escucha(motivo))
    throw new ApiError(motivo, 401, true)
  }
  throw new ApiError(mensajeDeError(json, respuesta.status), respuesta.status)
}
