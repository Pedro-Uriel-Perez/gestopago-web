import { useCallback, useRef, useState } from 'react'
import { ApiError } from '../api/cliente'
import { api } from '../api/servicios'
import type { CodigoPostalInfo, Nacionalidad, Ocupacion, RangoIngreso } from '../modelos'

export interface CatalogosRegistro {
  nacionalidades: Nacionalidad[]
  ocupaciones: Ocupacion[]
  rangos: RangoIngreso[]
}

export const cargarCatalogosRegistro = async (): Promise<CatalogosRegistro> => {
  const [nacionalidades, ocupaciones, rangos] = await Promise.all([
    api.obtenerNacionalidades(),
    api.obtenerOcupaciones(),
    api.obtenerRangosIngreso(),
  ])
  return { nacionalidades, ocupaciones, rangos }
}

export type ConsultaCodigoPostal =
  | { fase: 'inactivo' }
  | { fase: 'buscando' }
  | { fase: 'encontrado'; info: CodigoPostalInfo }
  | { fase: 'no-existe' }
  /** El backend aun no carga el catalogo o no respondio: se escriben a mano. */
  | { fase: 'sin-catalogo' }

/**
 * Busca el codigo postal en el catalogo de Correos de Mexico en cuanto tiene
 * 5 digitos. Si llega la respuesta de un codigo que el cliente ya cambio, se
 * descarta.
 */
export function useCodigoPostal() {
  const [consulta, setConsulta] = useState<ConsultaCodigoPostal>({ fase: 'inactivo' })
  const ultimo = useRef('')

  const buscar = useCallback(async (codigoPostal: string): Promise<CodigoPostalInfo | null> => {
    ultimo.current = codigoPostal
    if (codigoPostal.length !== 5) {
      setConsulta({ fase: 'inactivo' })
      return null
    }
    setConsulta({ fase: 'buscando' })
    try {
      const info = await api.consultarCodigoPostal(codigoPostal)
      if (ultimo.current !== codigoPostal) return null
      setConsulta({ fase: 'encontrado', info })
      return info
    } catch (e) {
      if (ultimo.current === codigoPostal) {
        setConsulta({ fase: e instanceof ApiError && e.status === 404 ? 'no-existe' : 'sin-catalogo' })
      }
      return null
    }
  }, [])

  const olvidar = useCallback(() => {
    ultimo.current = ''
    setConsulta({ fase: 'inactivo' })
  }, [])

  return { consulta, buscar, olvidar }
}

/**
 * Revisa con el backend que el dominio del correo exista (al salir del
 * campo). Sin conexion no se marca nada: el backend lo revisa otra vez al
 * registrar.
 */
export function useVerificacionCorreo() {
  const [revisado, setRevisado] = useState<{ correo: string; mensaje: string | null } | null>(null)

  const verificar = useCallback(async (correo: string) => {
    try {
      const r = await api.verificarCorreo(correo)
      setRevisado({ correo, mensaje: r.valido ? null : r.mensaje })
    } catch {
      setRevisado(null)
    }
  }, [])

  const errorPara = (correo: string): string | null =>
    revisado !== null && revisado.correo === correo ? revisado.mensaje : null

  return { verificar, errorPara }
}
