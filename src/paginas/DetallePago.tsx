import { Link, useParams } from 'react-router-dom'
import { api } from '../api/servicios'
import { ConDatos, Dato, EtiquetaEstado, LogoProveedor } from '../componentes/Comunes'
import { IconoAtras } from '../componentes/Iconos'
import { dinero, fechaLarga } from '../formato'
import { useCarga } from '../hooks/useCarga'
import { ETIQUETA_ESTADO } from '../modelos'

/** Detalle de una transaccion del historial (GET /compras/{id}). */
export default function DetallePago() {
  const { id } = useParams()
  const carga = useCarga(() => api.obtenerPago(Number(id)), [id])

  return (
    <div className="pagina pagina-angosta">
      <div className="encabezado-pagina">
        <Link to="/historial" className="boton-icono" aria-label="Regresar al historial"><IconoAtras /></Link>
        <h1>Detalle del pago</h1>
      </div>
      <ConDatos carga={carga}>
        {(pago) => (
          <div className="pila" style={{ gap: 20 }}>
            <div className="pila-chica centro" style={{ alignItems: 'center' }}>
              <LogoProveedor url={pago.logoUrl} tamano={72} />
              <p className="suave">{pago.nombreServicio || pago.nombreProducto}</p>
              <p className="monto-grande">{dinero(pago.monto)}</p>
              <EtiquetaEstado estado={pago.estado} />
            </div>
            <dl className="tarjeta">
              <Dato etiqueta="Producto" valor={pago.nombreProducto} />
              {pago.referencia && <Dato etiqueta="Referencia" valor={pago.referencia} />}
              {pago.telefono && <Dato etiqueta="Teléfono" valor={pago.telefono} />}
              {pago.fecha && <Dato etiqueta="Fecha" valor={fechaLarga(pago.fecha)} />}
              <Dato etiqueta="Folio" valor={pago.idTransaccion || 'Sin folio'} />
              {pago.numeroAutorizacion && <Dato etiqueta="Autorización" valor={pago.numeroAutorizacion} />}
              <Dato etiqueta="Estado" valor={ETIQUETA_ESTADO[pago.estado]} />
            </dl>
            {pago.mensaje && <p className="suave centro">{pago.mensaje}</p>}
          </div>
        )}
      </ConDatos>
    </div>
  )
}
