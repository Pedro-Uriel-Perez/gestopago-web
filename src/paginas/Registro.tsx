import { useEffect, useState, type SubmitEvent, type ReactNode } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { api } from '../api/servicios'
import { GiradorEnBoton, Marca } from '../componentes/Comunes'
import { useAvisos } from '../contexto/useAvisos'
import type { Nacionalidad } from '../modelos'
import { cuerpoRegistro, validarRegistro, type DatosRegistro, type Errores } from '../validaciones'

const ESTADOS_CIVILES: Record<string, string> = {
  SOLTERO: 'Soltero(a)',
  CASADO: 'Casado(a)',
  DIVORCIADO: 'Divorciado(a)',
  VIUDO: 'Viudo(a)',
  UNION_LIBRE: 'Unión libre',
}

const VACIO: DatosRegistro = {
  nombre: '', segundoNombre: '', apellidoPaterno: '', apellidoMaterno: '', fechaNacimiento: '',
  curp: '', rfc: '', sexo: 'M', nacionalidadId: '', estadoCivil: '', correoElectronico: '',
  password: '', confirmarPassword: '', telefonoMovil: '', telefonoAlternativo: '', ocupacion: '',
  empresa: '', ingresoMensual: '', calle: '', numeroExterior: '', numeroInterior: '', colonia: '',
  municipio: '', estado: '', codigoPostal: '', pais: 'México',
}

type Campo = keyof DatosRegistro

/** Alta de cliente (onboarding). Al registrarse se le abre una cuenta automaticamente. */
export default function Registro() {
  const navegar = useNavigate()
  const { avisar, mostrarError } = useAvisos()
  const [datos, setDatos] = useState<DatosRegistro>(VACIO)
  const [errores, setErrores] = useState<Errores>({})
  const [nacionalidades, setNacionalidades] = useState<Nacionalidad[]>([])
  const [cargando, setCargando] = useState(false)

  useEffect(() => {
    api.obtenerNacionalidades().then(setNacionalidades).catch(mostrarError)
  }, [mostrarError])

  const cambiar = (campo: Campo, valor: string) => setDatos((d) => ({ ...d, [campo]: valor }))

  const registrar = async (e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault()
    const nuevos = validarRegistro(datos)
    setErrores(nuevos)
    if (Object.keys(nuevos).length > 0) {
      document.getElementById(Object.keys(nuevos)[0])?.focus()
      return
    }
    setCargando(true)
    try {
      await api.registrarCliente(cuerpoRegistro(datos))
      avisar('¡Listo! Tu cuenta se creó. Ya puedes iniciar sesión.')
      void navegar('/login', { replace: true })
    } catch (error) {
      mostrarError(error)
    } finally {
      setCargando(false)
    }
  }

  const campo = (
    nombre: Campo,
    etiqueta: string,
    props: {
      tipo?: string
      autoComplete?: string
      ayuda?: string
      max?: number
      soloDigitos?: boolean
      mayusculas?: boolean
      inputMode?: 'numeric' | 'decimal' | 'email' | 'tel'
    } = {},
  ): ReactNode => {
    const error = errores[nombre]
    const descripcion = [error && `error-${nombre}`, props.ayuda && `ayuda-${nombre}`].filter(Boolean).join(' ')
    return (
      <div className="campo">
        <label htmlFor={nombre}>{etiqueta}</label>
        <input
          id={nombre}
          type={props.tipo ?? 'text'}
          autoComplete={props.autoComplete}
          inputMode={props.inputMode}
          maxLength={props.max}
          value={datos[nombre]}
          onChange={(e) => {
            let valor = e.target.value
            if (props.soloDigitos) valor = valor.replace(/\D/g, '')
            if (props.mayusculas) valor = valor.toUpperCase()
            cambiar(nombre, valor)
          }}
          aria-invalid={Boolean(error)}
          aria-describedby={descripcion || undefined}
        />
        {props.ayuda && !error && <span id={`ayuda-${nombre}`} className="ayuda">{props.ayuda}</span>}
        {error && <span id={`error-${nombre}`} className="error-campo">{error}</span>}
      </div>
    )
  }

  const seleccion = (nombre: Campo, etiqueta: string, opciones: [string, string][]) => (
    <div className="campo">
      <label htmlFor={nombre}>{etiqueta}</label>
      <select
        id={nombre}
        value={datos[nombre]}
        onChange={(e) => cambiar(nombre, e.target.value)}
        aria-invalid={Boolean(errores[nombre])}
        aria-describedby={errores[nombre] ? `error-${nombre}` : undefined}
      >
        <option value="">Elegir…</option>
        {opciones.map(([valor, texto]) => <option key={valor} value={valor}>{texto}</option>)}
      </select>
      {errores[nombre] && <span id={`error-${nombre}`} className="error-campo">{errores[nombre]}</span>}
    </div>
  )

  return (
    <div className="pantalla-centrada" style={{ placeItems: 'start center' }}>
      <form className="pila" style={{ width: '100%', maxWidth: 640, gap: 28 }} onSubmit={registrar} noValidate>
        <div className="fila-entre">
          <Marca />
          <Link to="/login">Ya tengo cuenta</Link>
        </div>
        <h1>Crea tu cuenta</h1>

        <fieldset className="pila">
          <legend>Datos personales</legend>
          <div className="dos-columnas apilar">
            {campo('nombre', 'Nombre', { autoComplete: 'given-name' })}
            {campo('segundoNombre', 'Segundo nombre (opcional)', { autoComplete: 'additional-name' })}
            {campo('apellidoPaterno', 'Apellido paterno', { autoComplete: 'family-name' })}
            {campo('apellidoMaterno', 'Apellido materno')}
            {campo('fechaNacimiento', 'Fecha de nacimiento', { tipo: 'date', autoComplete: 'bday' })}
            <div className="campo">
              <span id="etiqueta-sexo" style={{ fontSize: 13, fontWeight: 500, color: 'var(--texto-suave)' }}>Sexo</span>
              <div className="segmentado" role="group" aria-labelledby="etiqueta-sexo">
                {[['M', 'Masculino'], ['F', 'Femenino']].map(([valor, texto]) => (
                  <button key={valor} type="button" aria-pressed={datos.sexo === valor} onClick={() => cambiar('sexo', valor)}>
                    {texto}
                  </button>
                ))}
              </div>
            </div>
            {seleccion('nacionalidadId', 'Nacionalidad', nacionalidades.map((n) => [String(n.id), n.nombre]))}
            {seleccion('estadoCivil', 'Estado civil', Object.entries(ESTADOS_CIVILES))}
            {campo('curp', 'CURP', { max: 18, mayusculas: true })}
            {campo('rfc', 'RFC', { max: 13, mayusculas: true })}
          </div>
        </fieldset>

        <fieldset className="pila">
          <legend>Contacto y acceso</legend>
          <div className="dos-columnas apilar">
            {campo('correoElectronico', 'Correo electrónico', { tipo: 'email', autoComplete: 'email', max: 100 })}
            {campo('telefonoMovil', 'Teléfono móvil', { inputMode: 'tel', max: 10, soloDigitos: true, autoComplete: 'tel' })}
            {campo('password', 'Contraseña', { tipo: 'password', autoComplete: 'new-password', ayuda: 'Mínimo 8 caracteres' })}
            {campo('confirmarPassword', 'Confirma tu contraseña', { tipo: 'password', autoComplete: 'new-password' })}
            {campo('telefonoAlternativo', 'Teléfono alternativo (opcional)', { inputMode: 'tel', max: 10, soloDigitos: true })}
          </div>
        </fieldset>

        <fieldset className="pila">
          <legend>Trabajo</legend>
          <div className="dos-columnas apilar">
            {campo('ocupacion', 'Ocupación', { autoComplete: 'organization-title' })}
            {campo('empresa', 'Empresa', { autoComplete: 'organization' })}
            {campo('ingresoMensual', 'Ingreso mensual', { tipo: 'number', inputMode: 'decimal' })}
          </div>
        </fieldset>

        <fieldset className="pila">
          <legend>Domicilio</legend>
          <div className="dos-columnas apilar">
            {campo('calle', 'Calle', { autoComplete: 'address-line1' })}
            {campo('numeroExterior', 'Núm. exterior')}
            {campo('numeroInterior', 'Núm. interior (opcional)')}
            {campo('colonia', 'Colonia')}
            {campo('municipio', 'Municipio o alcaldía', { autoComplete: 'address-level2' })}
            {campo('estado', 'Estado', { autoComplete: 'address-level1' })}
            {campo('codigoPostal', 'Código postal', { inputMode: 'numeric', max: 5, soloDigitos: true, autoComplete: 'postal-code' })}
            {campo('pais', 'País', { autoComplete: 'country-name' })}
          </div>
        </fieldset>

        <button type="submit" className="boton boton-primario boton-ancho" disabled={cargando}>
          {cargando ? <GiradorEnBoton /> : 'Crear mi cuenta'}
        </button>
      </form>
    </div>
  )
}
