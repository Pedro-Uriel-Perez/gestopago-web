import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { ApiError, sesion } from '../api/cliente'
import { ContextoAvisos, type Avisos } from './useAvisos'

/**
 * Mensajes cortos (tipo "snackbar") y manejo comun de errores. Si el backend
 * dice que la sesion expiro, regresa al login desde cualquier pantalla.
 */
export const ProveedorAvisos = ({ children }: { children: ReactNode }) => {
  const [mensaje, setMensaje] = useState<string | null>(null)
  const temporizador = useRef<number | undefined>(undefined)
  const navegar = useNavigate()

  const avisar = useCallback((texto: string) => {
    setMensaje(texto)
    window.clearTimeout(temporizador.current)
    temporizador.current = window.setTimeout(() => setMensaje(null), 5000)
  }, [])

  useEffect(
    () =>
      sesion.alExpirar(() => {
        void navegar('/login', { replace: true, state: { mensaje: 'Tu sesión expiró. Inicia sesión de nuevo.' } })
      }),
    [navegar],
  )

  const mostrarError = useCallback(
    (error: unknown) => {
      if (error instanceof ApiError && error.sesionExpirada) return
      avisar(error instanceof Error ? error.message : String(error))
    },
    [avisar],
  )

  const valor = useMemo<Avisos>(() => ({ avisar, mostrarError }), [avisar, mostrarError])

  return (
    <ContextoAvisos.Provider value={valor}>
      {children}
      <div aria-live="polite">{mensaje && <div className="toast">{mensaje}</div>}</div>
    </ContextoAvisos.Provider>
  )
}
