import { useEffect, useState, type SubmitEvent } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { ApiError } from '../api/cliente'
import { api } from '../api/servicios'
import { GiradorEnBoton } from '../componentes/Comunes'
import { IconoAtras } from '../componentes/Iconos'
import { useAvisos } from '../contexto/useAvisos'
import { dinero } from '../formato'
import { numeroOculto, resultadoRechazado, type CompraResultado } from '../modelos'
import type { DatosPin } from './Compra'

/** El backend guarda la compra pendiente 5 minutos: de ahi la cuenta regresiva. */
const VIGENCIA_MS = 5 * 60 * 1000

export interface DatosResultado {
  resultado: CompraResultado
  nombreProducto: string
  monto: number
}

/** Paso 2: el cliente confirma el pago con el codigo de su app de autenticacion. */
export default function Pin() {
  const datos = useLocation().state as DatosPin | null
  const navegar = useNavigate()
  const { mostrarError } = useAvisos()
  const [pin, setPin] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [vence] = useState(() => Date.now() + VIGENCIA_MS)
  const [restante, setRestante] = useState(VIGENCIA_MS)

  useEffect(() => {
    const intervalo = window.setInterval(() => setRestante(Math.max(0, vence - Date.now())), 1000)
    return () => window.clearInterval(intervalo)
  }, [vence])

  // Sin datos (se recargo la pagina o se entro directo): la operacion se perdio.
  if (!datos) return <Navigate to="/pagar" replace />

  const vencido = restante === 0
  const minutos = Math.floor(restante / 60000)
  const segundos = String(Math.floor((restante % 60000) / 1000)).padStart(2, '0')

  const mostrarResultado = (resultado: CompraResultado) => {
    const estado: DatosResultado = { resultado, nombreProducto: datos.producto.nombreProducto, monto: datos.monto }
    void navegar('/resultado', { replace: true, state: estado })
  }

  const confirmar = async (e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (pin.length !== 6 || vencido) return
    setEnviando(true)
    try {
      mostrarResultado(await api.confirmarCompra(datos.operacionId, pin))
    } catch (error) {
      if (error instanceof ApiError && error.operacionRechazada) {
        // El saldo ya no alcanzaba al confirmar (no llego a GestoPago): es un
        // resultado, no un error de captura. Los rechazos de GestoPago llegan
        // como respuesta normal, con su comprobante.
        mostrarResultado(resultadoRechazado(error.message))
      } else {
        // Codigo incorrecto, operacion vencida, etc.: se queda aqui para corregir.
        mostrarError(error)
      }
    } finally {
      setEnviando(false)
    }
  }

  return (
    <div className="pagina pagina-angosta">
      <div className="encabezado-pagina">
        <Link to={`/pagar/${datos.producto.idProducto}`} className="boton-icono" aria-label="Regresar al paso 1">
          <IconoAtras />
        </Link>
        <h1>Paso 2 de 2</h1>
      </div>
      <div className="pila centro" style={{ marginBottom: 24 }}>
        <p className="suave">{[datos.producto.nombreProducto, datos.destino].filter(Boolean).join(' · ')}</p>
        <p className="monto-grande" style={{ fontSize: 52 }}>{dinero(datos.monto)}</p>
        <p className="suave">Desde cuenta {numeroOculto(datos.cuenta.numeroCuenta)}</p>
      </div>
      <form className="pila" onSubmit={confirmar} noValidate>
        <div>
          <h2>Confirma con tu app de autenticación</h2>
          <p className={vencido ? 'error-texto' : 'suave'}>
            {vencido
              ? 'La operación venció. Regresa e inicia la compra de nuevo.'
              : `Escribe el código de GestoPago que muestra tu app · la operación vence en ${minutos}:${segundos}`}
          </p>
        </div>
        <div className="campo">
          <label htmlFor="pin">Código de 6 dígitos</label>
          <input
            id="pin"
            className="pin-input"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            placeholder="••••••"
            value={pin}
            disabled={vencido || enviando}
            onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))}
          />
        </div>
        <button type="submit" className="boton boton-primario boton-ancho" disabled={enviando || vencido || pin.length !== 6}>
          {enviando ? <GiradorEnBoton /> : `Pagar ${dinero(datos.monto)}`}
        </button>
      </form>
    </div>
  )
}
