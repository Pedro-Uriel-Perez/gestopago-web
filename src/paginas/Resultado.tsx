import type { ReactNode } from 'react'
import { Link, Navigate, useLocation } from 'react-router-dom'
import { Dato } from '../componentes/Comunes'
import { BotonImprimir, Comprobante } from '../componentes/Comprobante'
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
 * Resultado de la operacion con sus tres casos bien diferenciados y su
 * comprobante (tambien cuando GestoPago la rechaza). Un pago solo se
 * muestra como exitoso si GestoPago lo confirmo.
 */
export default function Resultado() {
  const datos = useLocation().state as DatosResultado | null
  if (!datos) return <Navigate to="/historial" replace />

  const { resultado, nombreProducto, monto } = datos
  const p = PRESENTACION[resultado.estado]
  const mensaje = resultado.estado !== 'EXITOSO' && resultado.mensaje ? resultado.mensaje : p.porDefecto

  return (
    <div className="pagina pagina-angosta pila" style={{ gap: 24, paddingTop: 48 }}>
      <div className="circulo-resultado no-imprimir" style={{ background: p.color }}>{p.icono}</div>
      <div className="centro pila-chica no-imprimir">
        <h1>{p.titulo}</h1>
        <output className="suave">{mensaje}</output>
        {resultado.estado === 'RECHAZADO' && <p className="suave">No se descontó nada de tu saldo.</p>}
        {resultado.saldoRestante && <p className="suave">Saldo restante: {dinero(Number(resultado.saldoRestante))}</p>}
      </div>
      {resultado.comprobante ? (
        <>
          <Comprobante pago={resultado.comprobante} />
          <p className="suave chico centro no-imprimir">También te enviamos este comprobante a tu correo.</p>
        </>
      ) : (
        <dl className="tarjeta">
          <Dato etiqueta="Producto" valor={nombreProducto} />
          <Dato etiqueta="Monto" valor={dinero(monto)} />
          <Dato etiqueta="Estado" valor={ETIQUETA_ESTADO[resultado.estado]} />
        </dl>
      )}
      <div className="dos-columnas no-imprimir">
        <Link to="/historial" className="boton boton-secundario">Ver historial</Link>
        <Link to="/" className="boton boton-primario">Listo</Link>
      </div>
      {resultado.comprobante && <BotonImprimir />}
    </div>
  )
}
