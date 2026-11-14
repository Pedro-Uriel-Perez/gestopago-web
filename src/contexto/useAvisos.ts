import { createContext, useContext } from 'react'

export interface Avisos {
  /** Muestra un mensaje corto unos segundos. */
  avisar: (mensaje: string) => void
  /** Muestra el mensaje de un error (si la sesion expiro, ya se redirigio al login). */
  mostrarError: (error: unknown) => void
}

export const ContextoAvisos = createContext<Avisos | null>(null)

export const useAvisos = (): Avisos => {
  const contexto = useContext(ContextoAvisos)
  if (!contexto) throw new Error('useAvisos debe usarse dentro de ProveedorAvisos')
  return contexto
}
