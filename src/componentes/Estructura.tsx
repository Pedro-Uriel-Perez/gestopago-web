import { useEffect } from 'react'
import { Navigate, NavLink, Outlet, useLocation } from 'react-router-dom'
import { sesion } from '../api/cliente'
import { api } from '../api/servicios'
import { REVISAR_SESIONES_MS } from '../config'
import { Marca } from './Comunes'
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
      <VigilanteDeSesion />
    </div>
  )
}

/**
 * Solo puede haber una sesion a la vez: si se inicia sesion en otro
 * dispositivo, esta se cierra. Se consulta cada pocos segundos para enterarse
 * aunque el cliente no este haciendo nada; la respuesta 401 trae el motivo y
 * el aviso comun (ProveedorAvisos) regresa al login mostrandolo. El backend
 * no cuenta esta consulta como actividad del usuario.
 */
const VigilanteDeSesion = () => {
  useEffect(() => {
    const intervalo = window.setInterval(() => {
      if (sesion.token) {
        api.obtenerSesiones().catch(() => {
          // 401: ya lo atiende ProveedorAvisos. Otro error (sin conexion): se reintenta despues.
        })
      }
    }, REVISAR_SESIONES_MS)
    return () => window.clearInterval(intervalo)
  }, [])
  return null
}
