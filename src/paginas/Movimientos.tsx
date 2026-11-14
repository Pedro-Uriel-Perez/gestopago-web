import { Link, useLocation } from 'react-router-dom'
import { api } from '../api/servicios'
import { ConDatos, FilaMovimiento } from '../componentes/Comunes'
import { IconoAtras } from '../componentes/Iconos'
import { dinero } from '../formato'
import { useCarga } from '../hooks/useCarga'
import type { Movimiento } from '../modelos'

const cargarMovimientos = async (): Promise<Movimiento[]> => {
  const perfil = await api.obtenerMiPerfil()
  return perfil.cuenta ? api.obtenerMovimientos(perfil.cuenta.numeroCuenta) : []
}

/**
 * Historial completo de movimientos de saldo. Si se llega desde Inicio usa
 * los que ya se tenian; si se entro directo por URL (o se recargo), los pide.
 */
export default function Movimientos() {
  const recibidos = (useLocation().state as { movimientos?: Movimiento[] } | null)?.movimientos ?? null
  const carga = useCarga(() => (recibidos ? Promise.resolve(recibidos) : cargarMovimientos()), [recibidos])

  return (
    <div className="pagina pagina-angosta">
      <div className="encabezado-pagina">
        <Link to="/" className="boton-icono" aria-label="Regresar al inicio"><IconoAtras /></Link>
        <h1>Movimientos</h1>
      </div>
      <ConDatos carga={carga}>
        {(movimientos) => (
          <div className="separada">
            {movimientos.map((m) => (
              <div key={m.id}>
                <FilaMovimiento movimiento={m} />
                <p className="suave chico" style={{ textAlign: 'right', paddingBottom: 8 }}>
                  Saldo después: {dinero(m.saldoResultante)}
                </p>
              </div>
            ))}
          </div>
        )}
      </ConDatos>
    </div>
  )
}
