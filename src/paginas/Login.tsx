import { useEffect, useState, type SubmitEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { api } from '../api/servicios'
import { PasoAutenticador } from '../componentes/Autenticador'
import { GiradorEnBoton, Marca } from '../componentes/Comunes'
import { IconoOjo, IconoOjoTachado } from '../componentes/Iconos'
import { useAvisos } from '../contexto/useAvisos'
import type { PasoLogin } from '../modelos'

const CORREO_VALIDO = /^[^@\s]+@[^@\s]+\.[^@\s]+$/

export default function Login() {
  const navegar = useNavigate()
  const ubicacion = useLocation()
  const { avisar, mostrarError } = useAvisos()
  const [correo, setCorreo] = useState('')
  const [password, setPassword] = useState('')
  const [verPassword, setVerPassword] = useState(false)
  const [errores, setErrores] = useState<{ correo?: string; password?: string }>({})
  const [cargando, setCargando] = useState(false)
  /** Despues de la contrasena: falta el codigo de la app (o conectarla). */
  const [segundoPaso, setSegundoPaso] = useState<PasoLogin | null>(null)

  const estado = ubicacion.state as { mensaje?: string; desde?: string } | null
  useEffect(() => {
    if (estado?.mensaje) avisar(estado.mensaje)
  }, [estado?.mensaje, avisar])

  const entrar = async (e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault()
    const nuevos: typeof errores = {}
    if (!correo.trim()) nuevos.correo = 'Escribe tu correo'
    else if (!CORREO_VALIDO.test(correo.trim())) nuevos.correo = 'El correo no es válido'
    if (!password) nuevos.password = 'Escribe tu contraseña'
    setErrores(nuevos)
    if (Object.keys(nuevos).length > 0) return

    setCargando(true)
    try {
      setSegundoPaso(await api.iniciarSesion(correo.trim(), password))
    } catch (error) {
      mostrarError(error)
    } finally {
      setCargando(false)
    }
  }

  if (segundoPaso) {
    return (
      <div className="pantalla-centrada">
        <div className="contenedor-angosto pila">
          <Marca />
          <PasoAutenticador
            paso={segundoPaso}
            alTerminar={() => void navegar(estado?.desde ?? '/', { replace: true })}
            alVencer={(mensaje) => {
              setSegundoPaso(null)
              avisar(mensaje)
            }}
          />
          <button type="button" className="boton-texto" onClick={() => setSegundoPaso(null)}>
            Usar otra cuenta
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="pantalla-centrada">
      <form className="contenedor-angosto pila" onSubmit={entrar} noValidate>
        <Marca />
        <h1 style={{ fontSize: 36, margin: '32px 0 8px' }}>Paga tus servicios en segundos.</h1>
        <div className="campo">
          <label htmlFor="correo">Correo electrónico</label>
          <input
            id="correo"
            type="email"
            autoComplete="email"
            placeholder="tu@correo.com"
            value={correo}
            onChange={(e) => setCorreo(e.target.value)}
            aria-invalid={Boolean(errores.correo)}
            aria-describedby={errores.correo ? 'error-correo' : undefined}
          />
          {errores.correo && <span id="error-correo" className="error-campo">{errores.correo}</span>}
        </div>
        <div className="campo">
          <label htmlFor="password">Contraseña</label>
          <div className="campo-con-boton">
            <input
              id="password"
              type={verPassword ? 'text' : 'password'}
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              aria-invalid={Boolean(errores.password)}
              aria-describedby={errores.password ? 'error-password' : undefined}
            />
            <button
              type="button"
              className="boton-icono"
              onClick={() => setVerPassword((v) => !v)}
              aria-label={verPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
            >
              {verPassword ? <IconoOjoTachado /> : <IconoOjo />}
            </button>
          </div>
          {errores.password && <span id="error-password" className="error-campo">{errores.password}</span>}
        </div>
        <button type="submit" className="boton boton-primario boton-ancho" disabled={cargando} style={{ marginTop: 16 }}>
          {cargando ? <GiradorEnBoton /> : 'Iniciar sesión'}
        </button>
        <p className="centro suave">
          ¿Nuevo en GestoPago? <Link to="/registro">Crea tu cuenta</Link>
        </p>
      </form>
    </div>
  )
}
