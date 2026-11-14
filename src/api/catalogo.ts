import type { Producto } from '../modelos'
import { api } from './servicios'

/**
 * El catalogo cambia una vez al dia (el backend lo sincroniza de GestoPago a
 * las 6 AM), asi que se pide una sola vez por visita y se reutiliza entre
 * pantallas en lugar de descargarlo en cada navegacion.
 */
let enMemoria: Promise<Producto[]> | null = null

export const obtenerCatalogo = (recargar = false): Promise<Producto[]> => {
  if (!enMemoria || recargar) {
    enMemoria = api.obtenerProductos().catch((error: unknown) => {
      enMemoria = null
      throw error
    })
  }
  return enMemoria
}

export const buscarProducto = async (idProducto: number): Promise<Producto | null> =>
  (await obtenerCatalogo()).find((p) => p.idProducto === idProducto) ?? null
