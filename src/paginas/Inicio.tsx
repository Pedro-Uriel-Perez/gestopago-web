import { useState, type SubmitEvent } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../api/servicios'
import { ConDatos, FilaMovimiento } from '../componentes/Comunes'
import { Dialogo } from '../componentes/Dialogo'
import { useAvisos } from '../contexto/useAvisos'
import { dinero } from '../formato'
import { useCarga } from '../hooks/useCarga'
import { numeroOculto, type Cliente, type Movimiento } from '../modelos'

const MAXIMO_DEPOSITO = 50_000

const cargarInicio = async (): Promise<{ cliente: Cliente; movimientos: Movimiento[] }> => {
  const cliente = await api.obtenerMiPerfil()
  const movimientos = cliente.cuenta ? await api.obtenerMovimientos(cliente.cuenta.numeroCuenta) : []
  return { cliente, movimientos }
}

export default function Inicio() {
  const { avisar, mostrarError } = useAvisos()
  const carga = useCarga(cargarInicio, [])
  const [depositando, setDepositando] = useState(false)

  const depositar = async (numeroCuenta: string, monto: number) => {
    try {
      await api.depositar(numeroCuenta, monto)
      setDepositando(false)
      avisar(`Se depositaron ${dinero(monto)}`)
      carga.recargar()
    } catch (e) {
      mostrarError(e)
    }
  }

  return (
    <div className="pagina">
      <ConDatos carga={carga}>
        {({ cliente, movimientos }) => {
          const cuenta = cliente.cuenta
          return (
            <div className="pila" style={{ gap: 24 }}>
              <h2>Hola, {cliente.nombre}</h2>
              <div>
                <p className="suave chico">
                  {cuenta ? `Saldo disponible · ${numeroOculto(cuenta.numeroCuenta)}` : 'Sin cuenta asignada'}
                </p>
                <p className="monto-grande">{dinero(cuenta?.saldoActual ?? 0)}</p>
              </div>
              <div className="dos-columnas" style={{ maxWidth: 480 }}>
                <Link to="/pagar" className="boton boton-primario">Pagar</Link>
                <button type="button" className="boton boton-secundario" disabled={!cuenta} onClick={() => setDepositando(true)}>
                  Depositar
                </button>
              </div>
              <MovimientosRecientes movimientos={movimientos} />
              {cuenta && (
                <DialogoDeposito
                  abierto={depositando}
                  alCerrar={() => setDepositando(false)}
                  alDepositar={(monto) => depositar(cuenta.numeroCuenta, monto)}
                />
              )}
            </div>
          )
        }}
      </ConDatos>
    </div>
  )
}

const MovimientosRecientes = ({ movimientos }: { movimientos: Movimiento[] }) => (
  <section className="tarjeta" aria-labelledby="titulo-movimientos" style={{ padding: '8px 16px' }}>
    <div className="fila-entre" style={{ padding: '8px 0' }}>
      <h3 id="titulo-movimientos">Movimientos</h3>
      {movimientos.length > 0 && <Link to="/movimientos" state={{ movimientos }}>Ver todos</Link>}
    </div>
    {movimientos.length === 0 && <p className="suave" style={{ padding: '20px 0' }}>Aún no tienes movimientos</p>}
    {movimientos.length > 0 && (
      <div className="separada">
        {movimientos.slice(0, 3).map((m) => <FilaMovimiento key={m.id} movimiento={m} />)}
      </div>
    )}
  </section>
)

const DialogoDeposito = ({
  abierto,
  alCerrar,
  alDepositar,
}: {
  abierto: boolean
  alCerrar: () => void
  alDepositar: (monto: number) => Promise<void>
}) => {
  const [monto, setMonto] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)

  const errorDeMonto = (): string | null => {
    const valor = Number(monto)
    if (!Number.isFinite(valor) || valor <= 0) return 'Escribe un monto mayor a cero'
    if (valor > MAXIMO_DEPOSITO) return `El máximo por depósito es ${dinero(MAXIMO_DEPOSITO)}`
    if (!/^\d+(\.\d{1,2})?$/.test(monto)) return 'Máximo dos decimales'
    return null
  }

  const aceptar = async (e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault()
    const problema = errorDeMonto()
    setError(problema)
    if (problema) return
    setEnviando(true)
    await alDepositar(Number(monto))
    setEnviando(false)
    setMonto('')
  }

  return (
    <Dialogo
      abierto={abierto}
      titulo="Depositar saldo"
      alCerrar={alCerrar}
      acciones={
        <>
          <button type="button" className="boton boton-texto" onClick={alCerrar}>Cancelar</button>
          <button type="submit" form="form-deposito" className="boton boton-primario" disabled={enviando}>
            {enviando ? 'Depositando…' : 'Depositar'}
          </button>
        </>
      }
    >
      <form id="form-deposito" onSubmit={aceptar} noValidate>
        <div className="campo">
          <label htmlFor="monto-deposito">Monto</label>
          <input
            id="monto-deposito"
            type="number"
            inputMode="decimal"
            min="0.01"
            step="0.01"
            placeholder="$ 0.00"
            value={monto}
            onChange={(e) => setMonto(e.target.value)}
            aria-invalid={Boolean(error)}
            aria-describedby={error ? 'error-deposito' : undefined}
          />
          {error && <span id="error-deposito" className="error-campo">{error}</span>}
        </div>
      </form>
    </Dialogo>
  )
}
