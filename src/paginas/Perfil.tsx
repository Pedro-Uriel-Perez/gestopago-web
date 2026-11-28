import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../api/servicios'
import { ConDatos, Dato } from '../componentes/Comunes'
import { IconoSalir } from '../componentes/Iconos'
import { useCarga } from '../hooks/useCarga'
import { nombreCompleto, resumenDomicilio } from '../modelos'

export default function Perfil() {
  const navegar = useNavigate()
  const carga = useCarga(() => api.obtenerMiPerfil(), [])
  const [saliendo, setSaliendo] = useState(false)

  /** Cierra solo la sesion de la web; la de la app movil sigue abierta. */
  const cerrarSesion = async () => {
    setSaliendo(true)
    try {
      await api.cerrarSesion()
    } catch {
      // Aunque falle la llamada, la sesion local ya se borro.
    }
    void navegar('/login', { replace: true })
  }

  return (
    <div className="pagina pagina-angosta">
      <ConDatos carga={carga}>
        {(cliente) => (
          <div className="pila" style={{ gap: 24 }}>
            <div className="fila">
              <span className="marca-circulo" style={{ width: 56, height: 56, fontSize: 24 }} aria-hidden="true">
                {cliente.nombre.charAt(0).toUpperCase() || '?'}
              </span>
              <div className="crece">
                <h1 style={{ fontSize: 22 }}>{nombreCompleto(cliente)}</h1>
                <p className="suave">{cliente.correoElectronico}</p>
              </div>
            </div>
            <dl className="tarjeta separada">
              {cliente.cuenta && <Dato etiqueta="Cuenta" valor={cliente.cuenta.numeroCuenta} />}
              <Dato etiqueta="Teléfono" valor={cliente.telefonoMovil} />
              <Dato etiqueta="CURP" valor={cliente.curp} />
              <Dato etiqueta="RFC" valor={cliente.rfc} />
              {cliente.nacionalidad && <Dato etiqueta="Nacionalidad" valor={cliente.nacionalidad} />}
              <Dato etiqueta="Ocupación" valor={`${cliente.ocupacion} · ${cliente.empresa}`} />
              {cliente.rangoIngreso && <Dato etiqueta="Ingreso mensual" valor={cliente.rangoIngreso} />}
              {cliente.domicilio && <Dato etiqueta="Domicilio" valor={resumenDomicilio(cliente.domicilio)} />}
            </dl>
            <button type="button" className="boton boton-secundario" onClick={cerrarSesion} disabled={saliendo}>
              <IconoSalir tamano={18} /> Cerrar sesión
            </button>
          </div>
        )}
      </ConDatos>
    </div>
  )
}
