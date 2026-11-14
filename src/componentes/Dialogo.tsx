import { useEffect, useRef, type ReactNode } from 'react'

/**
 * Ventana modal accesible con el elemento nativo <dialog>: atrapa el foco,
 * se cierra con Escape y anuncia su titulo a los lectores de pantalla.
 */
export const Dialogo = ({
  abierto,
  titulo,
  alCerrar,
  children,
  acciones,
}: {
  abierto: boolean
  titulo: string
  alCerrar: () => void
  children: ReactNode
  acciones: ReactNode
}) => {
  const ref = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const dialogo = ref.current
    if (!dialogo) return
    if (abierto && !dialogo.open) dialogo.showModal()
    if (!abierto && dialogo.open) dialogo.close()
  }, [abierto])

  return (
    <dialog ref={ref} aria-labelledby="titulo-dialogo" onClose={alCerrar}>
      <h2 id="titulo-dialogo" style={{ marginBottom: 12 }}>{titulo}</h2>
      {children}
      <div className="dialogo-acciones">{acciones}</div>
    </dialog>
  )
}
