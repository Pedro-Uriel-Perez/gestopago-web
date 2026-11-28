import { dinero, fechaLarga } from '../formato'
import { ETIQUETA_ESTADO, horaLocalLegible, type Pago } from '../modelos'
import { Dato, EtiquetaEstado, LogoProveedor } from './Comunes'

/** Renglones del ticket en orden; los que no traen valor no se muestran. */
const renglones = (p: Pago): [string, string | null][] => [
  ['Folio', `#${p.id}`],
  ['Número de autorización', p.numeroAutorizacion],
  ['Folio GestoPago (ID_TX)', p.idTransaccion],
  ['Teléfono', p.telefono],
  ['Referencia', p.referencia],
  ['Producto', p.nombreProducto || null],
  ['Código de canje', p.codigoCanje],
  ['Comisión', p.comision],
  ['Fecha', p.fecha ? fechaLarga(p.fecha) : null],
  ['Hora local enviada', horaLocalLegible(p.horaLocal)],
  ['UPC', p.upc],
  ['Dispositivo', p.dispositivo],
  ['Unidad', p.unidad],
  ['Respuesta GestoPago', [p.codigoRespuesta, p.mensaje].filter(Boolean).join(' · ') || null],
  ['Estado', ETIQUETA_ESTADO[p.estado]],
  ['Cuenta', p.cuenta],
  ['Titular', p.cliente],
]

/**
 * Comprobante (ticket) de un pago, exitoso, rechazado o pendiente: lo mismo
 * que se envia por correo. Se puede imprimir o guardar como PDF.
 */
export const Comprobante = ({ pago }: { pago: Pago }) => (
  <article className="comprobante tarjeta" aria-label="Comprobante de pago">
    <header className="pila-chica centro" style={{ alignItems: 'center' }}>
      <LogoProveedor url={pago.logoUrl} tamano={64} />
      <p style={{ fontWeight: 600 }}>{pago.concepto}</p>
      <p className="monto-grande">{dinero(pago.monto)}</p>
      <EtiquetaEstado estado={pago.estado} />
    </header>
    <dl className="comprobante-datos">
      {renglones(pago)
        .filter((r): r is [string, string] => Boolean(r[1]))
        .map(([etiqueta, valor]) => (
          <Dato key={etiqueta} etiqueta={etiqueta} valor={valor} />
        ))}
    </dl>
    {pago.leyenda && <p className="suave chico comprobante-leyenda">{pago.leyenda}</p>}
  </article>
)

export const BotonImprimir = () => (
  <button type="button" className="boton boton-secundario no-imprimir" onClick={() => window.print()}>
    Imprimir o guardar PDF
  </button>
)
