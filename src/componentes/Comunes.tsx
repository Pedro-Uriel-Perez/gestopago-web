import { useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { fechaCorta, importeConSigno } from '../formato'
import { ETIQUETA_ESTADO, tituloMovimiento, type EstadoPago, type Movimiento } from '../modelos'
import { IconoAbajo, IconoArriba, IconoCartera, IconoCelular, IconoCheck, IconoCruz, IconoReloj } from './Iconos'

export const Marca = () => (
  <Link to="/" className="marca" aria-label="GestoPago, ir al inicio">
    <span className="marca-circulo" aria-hidden="true">G</span>
    <span>GestoPago</span>
  </Link>
)

export const Cargando = ({ texto = 'Cargando…' }: { texto?: string }) => (
  <output className="cargando">
    <span className="girador" aria-hidden="true" />
    <span className="sr-only">{texto}</span>
  </output>
)

export const GiradorEnBoton = () => <span className="girador girador-chico" aria-hidden="true" />

/**
 * Logotipo del proveedor (imagen publica de GestoPago por servicio). Si el
 * servicio no tiene logo o no carga, se muestra un icono en su lugar.
 */
export const LogoProveedor = ({
  url,
  tamano = 44,
  respaldo = <IconoCelular />,
}: {
  url: string | null
  tamano?: number
  respaldo?: ReactNode
}) => {
  const [fallo, setFallo] = useState(false)
  return (
    <span className="logo-proveedor" style={{ width: tamano, height: tamano }}>
      {url && !fallo ? <img src={url} alt="" loading="lazy" onError={() => setFallo(true)} /> : respaldo}
    </span>
  )
}

const ICONO_ESTADO: Record<EstadoPago, ReactNode> = {
  EXITOSO: <IconoCheck tamano={14} />,
  RECHAZADO: <IconoCruz tamano={14} />,
  PENDIENTE: <IconoReloj tamano={14} />,
}

/** Cada estado cambia de color Y de icono, para no depender solo del color. */
export const EtiquetaEstado = ({ estado }: { estado: EstadoPago }) => (
  <span className={`estado estado-${estado}`}>
    {ICONO_ESTADO[estado]}
    {ETIQUETA_ESTADO[estado]}
  </span>
)

export const Dato = ({ etiqueta, valor }: { etiqueta: string; valor: ReactNode }) => (
  <div className="dato">
    <dt>{etiqueta}</dt>
    <dd>{valor}</dd>
  </div>
)

export const ErrorCarga = ({ mensaje, alReintentar }: { mensaje: string; alReintentar: () => void }) => (
  <div className="pila centro" style={{ padding: '48px 0' }}>
    <p className="error-texto">{mensaje}</p>
    <div>
      <button type="button" className="boton boton-secundario" onClick={alReintentar}>
        Reintentar
      </button>
    </div>
  </div>
)

/**
 * Muestra el estado de una carga de datos: el indicador mientras llega, el
 * error con "Reintentar" si fallo, o el contenido cuando ya hay datos.
 */
export function ConDatos<T>({
  carga,
  children,
}: {
  carga: { datos: T | null; error: string | null; recargar: () => void }
  children: (datos: T) => ReactNode
}) {
  if (carga.datos !== null) return <>{children(carga.datos)}</>
  if (carga.error) return <ErrorCarga mensaje={carga.error} alReintentar={carga.recargar} />
  return <Cargando />
}

const iconoMovimiento = (tipo: string, entrada: boolean): ReactNode => {
  if (tipo === 'COMPRA') return <IconoCelular tamano={18} />
  if (tipo === 'APERTURA') return <IconoCartera tamano={18} />
  return entrada ? <IconoArriba tamano={18} /> : <IconoAbajo tamano={18} />
}

export const FilaMovimiento = ({ movimiento }: { movimiento: Movimiento }) => {
  const entrada = movimiento.importe > 0
  const icono = iconoMovimiento(movimiento.tipoMovimiento, entrada)
  return (
    <div className="fila" style={{ padding: '12px 0' }}>
      <span className="icono-circulo" style={{ color: entrada ? 'var(--acento)' : 'var(--texto)' }}>{icono}</span>
      <div className="crece">
        <p className="recortar" style={{ fontWeight: 500 }}>
          {movimiento.descripcion || tituloMovimiento(movimiento.tipoMovimiento)}
        </p>
        <p className="suave chico">
          {tituloMovimiento(movimiento.tipoMovimiento)} · {fechaCorta(movimiento.fecha)}
        </p>
      </div>
      <strong style={{ color: entrada ? 'var(--acento)' : 'var(--texto)' }}>{importeConSigno(movimiento.importe)}</strong>
    </div>
  )
}
