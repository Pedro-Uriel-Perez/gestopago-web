import type { ReactNode } from 'react'
import { Link, Navigate, useLocation } from 'react-router-dom'
import { Dato } from '../componentes/Comunes'
import { IconoCheck, IconoCruz, IconoReloj } from '../componentes/Iconos'
import { dinero } from '../formato'
import { ETIQUETA_ESTADO, type EstadoPago } from '../modelos'
import type { DatosResultado } from './Pin'

const PRESENTACION: Record<EstadoPago, { titulo: string; color: string; icono: ReactNode; porDefecto: string }> = {
  EXITOSO: {
    titulo: '¡Pago realizado!',
    color: 'var(--acento)',
    icono: <IconoCheck tamano={44} />,
    porDefecto: 'Tu pago se procesó correctamente.',
  },
  RECHAZADO: {
    titulo: 'Pago rechazado',
    color: 'var(--error)',
    icono: <IconoCruz tamano={44} />,
    porDefecto: 'La operación no se realizó.',
  },
  PENDIENTE: {
    titulo: 'Pago pendiente de confirmar',
    color: 'var(--pendiente)',
    icono: <IconoReloj tamano={44} />,
    porDefecto: 'No pudimos confirmar el resultado. No lo intentes de nuevo; se verificará.',
  },
}

/**
 * Resultado de la operacion con sus tres casos bien diferenciados. Un pago
 * solo se muestra como exitoso si GestoPago lo confirmo con autorizacion.
 */
export default function Resultado() {
  const datos = useLocation().state as DatosResultado | null
  if (!datos) return <Navigate to="/historial" replace />

  const { resultado, nombreProducto, monto } = datos
  const p = PRESENTACION[resultado.estado]
  const mensaje = resultado.estado !== 'EXITOSO' && resultado.mensaje ? resultado.mensaje : p.porDefecto

  return (
    <div className="pagina pagina-angosta pila" style={{ gap: 24, paddingTop: 48 }}>
      <div className="circulo-resultado" style={{ background: p.color }}>{p.icono}</div>
      <div className="centro pila-chica">
        <h1 role="status">{p.titulo}</h1>
        <p className="suave">{mensaje}</p>
        {resultado.estado === 'RECHAZADO' && <p className="suave">No se descontó nada de tu saldo.</p>}
      </div>
      <dl className="tarjeta">
        <Dato etiqueta="Producto" valor={nombreProducto} />
        <Dato etiqueta="Monto" valor={dinero(monto)} />
        <Dato etiqueta="Estado" valor={ETIQUETA_ESTADO[resultado.estado]} />
        {resultado.idTransaccion && <Dato etiqueta="Folio" valor={resultado.idTransaccion} />}
        {resultado.numeroAutorizacion && <Dato etiqueta="Autorización" valor={resultado.numeroAutorizacion} />}
        {resultado.saldoRestante && <Dato etiqueta="Saldo restante" valor={dinero(Number(resultado.saldoRestante))} />}
      </dl>
      <div className="dos-columnas">
        <Link to="/historial" className="boton boton-secundario">Ver historial</Link>
        <Link to="/" className="boton boton-primario">Listo</Link>
      </div>
    </div>
  )
}
