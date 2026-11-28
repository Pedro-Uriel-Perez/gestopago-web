import { Link } from 'react-router-dom'
import { api } from '../api/servicios'
import { ConDatos, FilaMovimiento } from '../componentes/Comunes'
import { dinero } from '../formato'
import { useCarga } from '../hooks/useCarga'
import { numeroOculto, type Cliente, type Movimiento } from '../modelos'

const cargarInicio = async (): Promise<{ cliente: Cliente; movimientos: Movimiento[] }> => {
  const cliente = await api.obtenerMiPerfil()
  const movimientos = cliente.cuenta ? await api.obtenerMovimientos(cliente.cuenta.numeroCuenta) : []
  return { cliente, movimientos }
}

/** Saldo de la cuenta (se abre con un saldo inicial; no hay depositos) y ultimos movimientos. */
export default function Inicio() {
  const carga = useCarga(cargarInicio, [])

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
              <div style={{ maxWidth: 240 }}>
                <Link to="/pagar" className="boton boton-primario boton-ancho">Pagar</Link>
              </div>
              <MovimientosRecientes movimientos={movimientos} />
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
