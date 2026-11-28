import type { ReactNode } from 'react'

type ModoTeclado = 'numeric' | 'decimal' | 'email' | 'tel'

/** Ayuda o error debajo del campo, enlazados con aria-describedby. */
const Mensajes = ({ id, error, ayuda }: { id: string; error?: string | null; ayuda?: ReactNode }) => (
  <>
    {ayuda && !error && <span id={`ayuda-${id}`} className="ayuda">{ayuda}</span>}
    {error && <span id={`error-${id}`} className="error-campo" aria-live="polite">{error}</span>}
  </>
)

const descritoPor = (id: string, error?: string | null, ayuda?: ReactNode): string | undefined =>
  [error && `error-${id}`, ayuda && !error && `ayuda-${id}`].filter(Boolean).join(' ') || undefined

export interface PropsCampoTexto {
  id: string
  etiqueta: string
  valor: string
  alCambiar: (valor: string) => void
  alSalir?: () => void
  error?: string | null
  ayuda?: ReactNode
  tipo?: string
  autoComplete?: string
  max?: number
  modoTeclado?: ModoTeclado
  soloLectura?: boolean
  deshabilitado?: boolean
}

export const CampoTexto = (p: PropsCampoTexto) => (
  <div className="campo">
    <label htmlFor={p.id}>{p.etiqueta}</label>
    <input
      id={p.id}
      type={p.tipo ?? 'text'}
      autoComplete={p.autoComplete}
      inputMode={p.modoTeclado}
      maxLength={p.max}
      value={p.valor}
      readOnly={p.soloLectura}
      disabled={p.deshabilitado}
      onChange={(e) => p.alCambiar(e.target.value)}
      onBlur={p.alSalir}
      aria-invalid={Boolean(p.error)}
      aria-describedby={descritoPor(p.id, p.error, p.ayuda)}
    />
    <Mensajes id={p.id} error={p.error} ayuda={p.ayuda} />
  </div>
)

export interface PropsCampoSeleccion {
  id: string
  etiqueta: string
  valor: string
  opciones: [string, string][]
  alCambiar: (valor: string) => void
  error?: string | null
  ayuda?: ReactNode
  textoVacio?: string
  deshabilitado?: boolean
}

export const CampoSeleccion = (p: PropsCampoSeleccion) => (
  <div className="campo">
    <label htmlFor={p.id}>{p.etiqueta}</label>
    <select
      id={p.id}
      value={p.valor}
      disabled={p.deshabilitado}
      onChange={(e) => p.alCambiar(e.target.value)}
      aria-invalid={Boolean(p.error)}
      aria-describedby={descritoPor(p.id, p.error, p.ayuda)}
    >
      <option value="">{p.textoVacio ?? 'Elegir…'}</option>
      {p.opciones.map(([valor, texto]) => (
        <option key={valor} value={valor}>{texto}</option>
      ))}
    </select>
    <Mensajes id={p.id} error={p.error} ayuda={p.ayuda} />
  </div>
)
