import { useState, type SubmitEvent, type ReactNode } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { buscarProducto } from '../api/catalogo'
import { api } from '../api/servicios'
import { ConDatos, GiradorEnBoton, LogoProveedor } from '../componentes/Comunes'
import { Dialogo } from '../componentes/Dialogo'
import { IconoAtras, IconoAyuda, IconoCelular, IconoCheck, IconoCruz, IconoRayo, IconoVerificado } from '../componentes/Iconos'
import { useAvisos } from '../contexto/useAvisos'
import { dinero } from '../formato'
import { useCarga } from '../hooks/useCarga'
import {
  esPagoDeServicio,
  numeroOculto,
  permiteContinuar,
  pideTelefono,
  precioFijo,
  type Cuenta,
  type EstadoReferencia,
  type Producto,
  type ReferenciaVerificada,
} from '../modelos'
import { REFERENCIA } from '../validaciones'

export interface DatosPin {
  operacionId: string
  producto: Producto
  monto: number
  destino: string | null
  cuenta: Cuenta
}

const errorReferencia = (valor: string): string | null => {
  if (!valor.trim()) return 'Escribe la referencia'
  if (!REFERENCIA.test(valor.trim())) return 'Solo letras y números, sin espacios (máximo 60)'
  return null
}

const cargarCompra = async (idProducto: number): Promise<{ producto: Producto; cuenta: Cuenta }> => {
  const [producto, perfil] = await Promise.all([buscarProducto(idProducto), api.obtenerMiPerfil()])
  if (!producto) throw new Error('Ese producto ya no está en el catálogo')
  if (!perfil.cuenta) throw new Error('No tienes una cuenta para pagar')
  return { producto, cuenta: perfil.cuenta }
}

/** Paso 1 de la compra: carga el producto y la cuenta, y muestra el formulario. */
export default function Compra() {
  const { idProducto } = useParams()
  const carga = useCarga(() => cargarCompra(Number(idProducto)), [idProducto])

  return (
    <div className="pagina pagina-angosta">
      <div className="encabezado-pagina">
        <Link to="/pagar" className="boton-icono" aria-label="Regresar al catálogo"><IconoAtras /></Link>
        <h1>Paso 1 de 2</h1>
      </div>
      <ConDatos carga={carga}>{({ producto, cuenta }) => <FormularioCompra producto={producto} cuenta={cuenta} />}</ConDatos>
    </div>
  )
}

/**
 * Telefono (recargas) o referencia + monto (servicios). En un pago de
 * servicio la referencia se valida con GestoPago antes de poder continuar.
 * Al continuar, el backend manda el PIN al correo.
 */
const FormularioCompra = ({ producto, cuenta }: { producto: Producto; cuenta: Cuenta }) => {
  const navegar = useNavigate()
  const { mostrarError } = useAvisos()
  const [telefono, setTelefono] = useState('')
  const [referencia, setReferencia] = useState('')
  const [monto, setMonto] = useState('')
  const [errores, setErrores] = useState<Record<string, string>>({})
  const [verificacion, setVerificacion] = useState<ReferenciaVerificada | null>(null)
  const [validando, setValidando] = useState(false)
  const [enviando, setEnviando] = useState(false)
  const [ayudaAbierta, setAyudaAbierta] = useState(false)

  const servicio = esPagoDeServicio(producto)
  const conTelefono = pideTelefono(producto)
  const precio = precioFijo(producto)
  const sinSaldo = precio !== null && precio > cuenta.saldoActual
  const referenciaValidada = !servicio || (verificacion !== null && permiteContinuar(verificacion))

  const validarReferencia = async () => {
    const error = errorReferencia(referencia)
    setErrores((e) => ({ ...e, referencia: error ?? '' }))
    if (error) return
    setValidando(true)
    try {
      const resultado = await api.verificarReferencia(producto.idProducto, referencia.trim())
      setVerificacion(resultado)
      const adeudo = resultado.saldoPendiente
      if (resultado.estado === 'VALIDA' && adeudo !== null && adeudo > 0 && !monto) setMonto(adeudo.toFixed(2))
    } catch (e) {
      mostrarError(e)
    } finally {
      setValidando(false)
    }
  }

  const erroresDelFormulario = (): Record<string, string> => {
    const nuevos: Record<string, string> = {}
    if (conTelefono && !/^\d{10}$/.test(telefono)) nuevos.telefono = 'Debe tener exactamente 10 dígitos'
    if (!servicio) return nuevos
    const error = errorReferencia(referencia)
    if (error) nuevos.referencia = error
    const valor = Number(monto)
    if (!Number.isFinite(valor) || valor <= 0) nuevos.monto = 'Escribe un monto mayor a cero'
    else if (!/^\d+(\.\d{1,2})?$/.test(monto)) nuevos.monto = 'Máximo dos decimales'
    else if (valor > cuenta.saldoActual) nuevos.monto = 'No te alcanza el saldo'
    return nuevos
  }

  const destino = (): string | null => {
    if (conTelefono) return telefono
    if (servicio) return `Referencia ${referencia.trim()}`
    return null
  }

  const continuar = async (e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault()
    const nuevos = erroresDelFormulario()
    setErrores(nuevos)
    if (Object.keys(nuevos).length > 0 || !referenciaValidada) return

    const montoAPagar = precio ?? Number(monto)
    setEnviando(true)
    try {
      const operacionId = await api.iniciarCompra({
        numeroCuenta: cuenta.numeroCuenta,
        idProducto: producto.idProducto,
        monto: montoAPagar,
        telefono: conTelefono ? telefono : undefined,
        referencia: servicio ? referencia.trim() : undefined,
      })
      const datos: DatosPin = { operacionId, producto, monto: montoAPagar, destino: destino(), cuenta }
      void navegar(`/pagar/${producto.idProducto}/pin`, { state: datos })
    } catch (error) {
      mostrarError(error)
    } finally {
      setEnviando(false)
    }
  }

  return (
    <form className="pila" onSubmit={continuar} noValidate>
      <div className="tarjeta fila">
        <LogoProveedor url={producto.logoUrl} tamano={52} respaldo={servicio ? <IconoRayo /> : <IconoCelular />} />
        <div className="crece">
          <h2 style={{ fontSize: 17 }}>{producto.nombreProducto}</h2>
          <p className="suave">{producto.nombreServicio} · {producto.categoria}</p>
        </div>
        {precio !== null && <strong style={{ fontFamily: 'var(--fuente-titulo)', fontSize: 20 }}>{dinero(precio)}</strong>}
      </div>
      {producto.descripcion && <p className="suave chico">{producto.descripcion}</p>}

      {conTelefono && (
        <div className="campo">
          <label htmlFor="telefono">Número a recargar</label>
          <input
            id="telefono"
            inputMode="tel"
            maxLength={10}
            placeholder="10 dígitos"
            value={telefono}
            onChange={(e) => setTelefono(e.target.value.replace(/\D/g, ''))}
            aria-invalid={Boolean(errores.telefono)}
            aria-describedby={errores.telefono ? 'error-telefono' : undefined}
          />
          {errores.telefono && <span id="error-telefono" className="error-campo">{errores.telefono}</span>}
        </div>
      )}

      {servicio && (
        <>
          <div className="campo">
            <label htmlFor="referencia">Referencia del recibo</label>
            <div className="campo-con-boton">
              <input
                id="referencia"
                maxLength={60}
                placeholder="Como aparece en tu recibo"
                value={referencia}
                onChange={(e) => {
                  setReferencia(e.target.value)
                  setVerificacion(null)
                }}
                aria-invalid={Boolean(errores.referencia)}
                aria-describedby={errores.referencia ? 'error-referencia' : undefined}
              />
              {producto.imagenReferenciaUrl && (
                <button type="button" className="boton-icono" aria-label="¿Dónde está mi referencia?" onClick={() => setAyudaAbierta(true)}>
                  <IconoAyuda />
                </button>
              )}
            </div>
            {errores.referencia && <span id="error-referencia" className="error-campo">{errores.referencia}</span>}
          </div>
          <button type="button" className="boton boton-secundario" onClick={validarReferencia} disabled={validando}>
            {validando ? <GiradorEnBoton /> : <IconoVerificado tamano={18} />}
            {validando ? 'Validando…' : 'Validar referencia'}
          </button>
          <div aria-live="polite">{verificacion && <ResultadoVerificacion verificacion={verificacion} />}</div>
          <div className="campo">
            <label htmlFor="monto">Monto a pagar</label>
            <input
              id="monto"
              type="number"
              inputMode="decimal"
              min="0.01"
              step="0.01"
              placeholder="$ 0.00"
              value={monto}
              onChange={(e) => setMonto(e.target.value)}
              aria-invalid={Boolean(errores.monto)}
              aria-describedby={errores.monto ? 'error-monto' : undefined}
            />
            {errores.monto && <span id="error-monto" className="error-campo">{errores.monto}</span>}
          </div>
        </>
      )}

      <p className="suave chico">
        Se cobrará de tu cuenta {numeroOculto(cuenta.numeroCuenta)} · saldo {dinero(cuenta.saldoActual)}
      </p>
      {sinSaldo && <p className="error-texto">Tu saldo no alcanza para este producto.</p>}
      <button type="submit" className="boton boton-primario boton-ancho" disabled={enviando || sinSaldo || !referenciaValidada}>
        {enviando ? <GiradorEnBoton /> : 'Continuar'}
      </button>
      <p className="suave chico centro">
        {referenciaValidada
          ? 'Te enviaremos un PIN de 6 dígitos a tu correo para confirmar.'
          : 'Valida la referencia para poder continuar con el pago.'}
      </p>

      {producto.imagenReferenciaUrl && (
        <Dialogo
          abierto={ayudaAbierta}
          titulo="¿Dónde está mi referencia?"
          alCerrar={() => setAyudaAbierta(false)}
          acciones={<button type="button" className="boton boton-primario" onClick={() => setAyudaAbierta(false)}>Entendido</button>}
        >
          <ImagenAyuda url={producto.imagenReferenciaUrl} />
        </Dialogo>
      )}
    </form>
  )
}

const ImagenAyuda = ({ url }: { url: string }) => {
  const [fallo, setFallo] = useState(false)
  if (fallo) {
    return <p className="suave">Este servicio no tiene imagen de ayuda. Busca en tu recibo el número de referencia, contrato o servicio.</p>
  }
  return <img src={url} alt="Ejemplo de recibo donde se señala la referencia" onError={() => setFallo(true)} />
}

const PRESENTACION_REFERENCIA: Record<EstadoReferencia, { color: string; titulo: string; icono: ReactNode }> = {
  VALIDA: { color: 'var(--acento)', titulo: 'Referencia válida', icono: <IconoCheck /> },
  INVALIDA: { color: 'var(--error)', titulo: 'Referencia no válida', icono: <IconoCruz /> },
  NO_VERIFICABLE: { color: 'var(--pendiente)', titulo: 'Sin validación en línea', icono: <IconoAyuda /> },
}

const textoAdeudo = (adeudo: number): string => {
  if (adeudo > 0) return `Adeudo: ${dinero(adeudo)}`
  if (adeudo === 0) return 'Sin adeudo pendiente'
  return `Saldo a favor: ${dinero(-adeudo)}`
}

const ResultadoVerificacion = ({ verificacion: v }: { verificacion: ReferenciaVerificada }) => {
  const p = PRESENTACION_REFERENCIA[v.estado]
  return (
    <div className="aviso-referencia" style={{ borderColor: p.color }}>
      <span style={{ color: p.color }}>{p.icono}</span>
      <div className="pila-chica">
        <strong style={{ color: p.color }}>{p.titulo}</strong>
        <span className="suave chico">{v.mensaje}</span>
        {v.estado === 'VALIDA' && v.saldoPendiente !== null && <strong>{textoAdeudo(v.saldoPendiente)}</strong>}
      </div>
    </div>
  )
}
