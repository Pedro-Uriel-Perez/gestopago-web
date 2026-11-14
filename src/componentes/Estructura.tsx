import { useEffect, useRef, useState } from 'react'
import { Navigate, NavLink, Outlet, useLocation } from 'react-router-dom'
import { sesion } from '../api/cliente'
import { api } from '../api/servicios'
import { REVISAR_SESIONES_MS } from '../config'
import { fechaCorta } from '../formato'
import { iniciadasDespuesDeLaMia, nombreDispositivo, type SesionActiva } from '../modelos'
import { Marca } from './Comunes'
import { Dialogo } from './Dialogo'
import { IconoHistorial, IconoInicio, IconoPagar, IconoPerfil } from './Iconos'

const SECCIONES = [
  { ruta: '/', texto: 'Inicio', Icono: IconoInicio },
  { ruta: '/pagar', texto: 'Pagar', Icono: IconoPagar },
  { ruta: '/historial', texto: 'Historial', Icono: IconoHistorial },
  { ruta: '/perfil', texto: 'Perfil', Icono: IconoPerfil },
]

/**
 * Estructura de las pantallas con sesion: menu lateral en escritorio y barra
 * inferior en celular. Si no hay sesion, manda al login.
 */
export const EstructuraConSesion = () => {
  const ubicacion = useLocation()
  if (!sesion.token) return <Navigate to="/login" replace state={{ desde: ubicacion.pathname }} />

  return (
    <div className="app">
      <aside className="menu-lateral">
        <Marca />
        <nav aria-label="Secciones">
          {SECCIONES.map(({ ruta, texto, Icono }) => (
            <NavLink key={ruta} to={ruta} end={ruta === '/'} className="enlace-menu">
              <Icono /> {texto}
            </NavLink>
          ))}
        </nav>
      </aside>
      <main className="contenido">
        <Outlet />
      </main>
      <nav className="menu-inferior" aria-label="Secciones">
        {SECCIONES.map(({ ruta, texto, Icono }) => (
          <NavLink key={ruta} to={ruta} end={ruta === '/'}>
            <Icono /> {texto}
          </NavLink>
        ))}
      </nav>
      <AlertaOtroDispositivo />
    </div>
  )
}

/**
 * Consulta las sesiones activas cada pocos segundos y avisa (una vez por
 * sesion) cuando aparece una en otro dispositivo abierta despues de esta. El
 * backend no cuenta esta consulta como actividad del usuario.
 */
const AlertaOtroDispositivo = () => {
  const [nueva, setNueva] = useState<SesionActiva | null>(null)
  const yaAvisadas = useRef(new Set<string>())

  useEffect(() => {
    let revisando = false
    const revisar = async () => {
      if (revisando || !sesion.token) return
      revisando = true
      try {
        const nuevas = iniciadasDespuesDeLaMia(await api.obtenerSesiones()).filter((s) => {
          const clave = `${s.dispositivo}|${s.fechaInicio?.toISOString()}`
          if (yaAvisadas.current.has(clave)) return false
          yaAvisadas.current.add(clave)
          return true
        })
        if (nuevas.length > 0) setNueva(nuevas[0])
      } catch {
        // Error pasajero o sin conexion: se reintenta en la siguiente vuelta.
      } finally {
        revisando = false
      }
    }
    const intervalo = window.setInterval(revisar, REVISAR_SESIONES_MS)
    return () => window.clearInterval(intervalo)
  }, [])

  const cuando = nueva ? fechaCorta(nueva.fechaInicio) : ''
  return (
    <Dialogo
      abierto={nueva !== null}
      titulo="Nuevo inicio de sesión"
      alCerrar={() => setNueva(null)}
      acciones={
        <button type="button" className="boton boton-primario" onClick={() => setNueva(null)}>
          Entendido
        </button>
      }
    >
      {nueva && (
        <div className="pila-chica">
          <p>
            Se inició sesión en tu cuenta desde <strong>{nombreDispositivo(nueva.dispositivo)}</strong>
            {cuando && ` (${cuando})`}.
          </p>
          <p className="suave">Tu sesión en este dispositivo sigue activa. Si no fuiste tú, cambia tu contraseña.</p>
        </div>
      )}
    </Dialogo>
  )
}
