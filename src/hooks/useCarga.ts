import { useCallback, useEffect, useState, type DependencyList } from 'react'

interface Carga<T> {
  datos: T | null
  error: string | null
  /** Vuelve a pedir los datos (por ejemplo, el boton "Reintentar"). */
  recargar: () => void
}

/**
 * Carga datos del backend al mostrar una pantalla, con su estado de error y
 * la opcion de reintentar. Si la pantalla se cierra antes de que llegue la
 * respuesta, el resultado se descarta.
 */
export function useCarga<T>(cargar: () => Promise<T>, dependencias: DependencyList): Carga<T> {
  const [estado, setEstado] = useState<{ datos: T | null; error: string | null }>({ datos: null, error: null })
  const [intento, setIntento] = useState(0)

  useEffect(() => {
    let vigente = true
    cargar().then(
      (datos) => vigente && setEstado({ datos, error: null }),
      (e: unknown) => vigente && setEstado((s) => ({ ...s, error: e instanceof Error ? e.message : String(e) })),
    )
    return () => {
      vigente = false
    }
    // La funcion "cargar" cambia en cada render; lo que decide recargar son
    // las dependencias que indica cada pantalla y el contador de reintentos.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [intento, ...dependencias])

  const recargar = useCallback(() => {
    setEstado((s) => ({ ...s, error: null }))
    setIntento((n) => n + 1)
  }, [])

  return { ...estado, recargar }
}
