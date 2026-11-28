import { Link, useParams } from 'react-router-dom'
import { api } from '../api/servicios'
import { ConDatos } from '../componentes/Comunes'
import { BotonImprimir, Comprobante } from '../componentes/Comprobante'
import { IconoAtras } from '../componentes/Iconos'
import { useCarga } from '../hooks/useCarga'

/** Detalle de una transaccion del historial (GET /compras/{id}): su comprobante. */
export default function DetallePago() {
  const { id } = useParams()
  const carga = useCarga(() => api.obtenerPago(Number(id)), [id])

  return (
    <div className="pagina pagina-angosta">
      <div className="encabezado-pagina no-imprimir">
        <Link to="/historial" className="boton-icono" aria-label="Regresar al historial"><IconoAtras /></Link>
        <h1>Comprobante</h1>
      </div>
      <ConDatos carga={carga}>
        {(pago) => (
          <div className="pila" style={{ gap: 20 }}>
            <Comprobante pago={pago} />
            <BotonImprimir />
          </div>
        )}
      </ConDatos>
    </div>
  )
}
