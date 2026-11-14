import { Link } from 'react-router-dom'
import { api } from '../api/servicios'
import { ConDatos, EtiquetaEstado, LogoProveedor } from '../componentes/Comunes'
import { dinero, fechaCorta } from '../formato'
import { useCarga } from '../hooks/useCarga'
import { destinoDePago, type Pago } from '../modelos'

/**
 * Historial de pagos del cliente autenticado (GET /compras): logotipo del
 * proveedor, fecha, referencia, importe, folio y estado.
 */
export default function Historial() {
  const carga = useCarga(() => api.obtenerHistorial(), [])

  return (
    <div className="pagina pila">
      <h1>Historial de pagos</h1>
      <ConDatos carga={carga}>{(pagos) => <ListaPagos pagos={pagos} />}</ConDatos>
    </div>
  )
}

const ListaPagos = ({ pagos }: { pagos: Pago[] }) => {
  if (pagos.length === 0) return <p className="suave centro" style={{ padding: '64px 0' }}>Aún no has hecho pagos</p>
  return (
    <ul className="lista">
      {pagos.map((p) => (
        <li key={p.id}>
          <Link to={`/historial/${p.id}`} className="item-lista">
            <LogoProveedor url={p.logoUrl} />
            <span className="crece">
              <span className="recortar" style={{ display: 'block', fontWeight: 600 }}>
                {p.nombreServicio || p.nombreProducto}
              </span>
              <span className="recortar suave chico" style={{ display: 'block' }}>
                {[fechaCorta(p.fecha), destinoDePago(p)].filter(Boolean).join(' · ')}
              </span>
              {p.idTransaccion && <span className="suave chico">Folio {p.idTransaccion}</span>}
            </span>
            <span style={{ textAlign: 'right' }}>
              <strong style={{ display: 'block' }}>{dinero(p.monto)}</strong>
              <EtiquetaEstado estado={p.estado} />
            </span>
          </Link>
        </li>
      ))}
    </ul>
  )
}
