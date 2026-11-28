import { useState, type ReactNode, type SubmitEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { api } from '../api/servicios'
import { PasoAutenticador } from '../componentes/Autenticador'
import { CamposDomicilio } from '../componentes/CamposDomicilio'
import { GiradorEnBoton, Marca } from '../componentes/Comunes'
import { CampoSeleccion, CampoTexto, type PropsCampoTexto } from '../componentes/Formulario'
import { useAvisos } from '../contexto/useAvisos'
import { completarCon, ENTIDADES, inicioCurp, inicioRfc } from '../curp'
import { useCarga } from '../hooks/useCarga'
import { useDomicilio } from '../hooks/useDomicilio'
import { cargarCatalogosRegistro, useVerificacionRemota } from '../hooks/useRegistro'
import type { PasoLogin } from '../modelos'
import {
  LIMITES,
  PASOS_REGISTRO,
  cuerpoRegistro,
  validarCorreo,
  validarRegistro,
  type Campo,
  type CampoDomicilio,
  type DatosDomicilio,
  type DatosRegistro,
  type Errores,
} from '../validaciones'

const ESTADOS_CIVILES: [string, string][] = [
  ['SOLTERO', 'Soltero(a)'],
  ['CASADO', 'Casado(a)'],
  ['DIVORCIADO', 'Divorciado(a)'],
  ['VIUDO', 'Viudo(a)'],
  ['UNION_LIBRE', 'Unión libre'],
]

type DatosPersonales = Omit<DatosRegistro, keyof DatosDomicilio>
type CampoPersonal = keyof DatosPersonales

const VACIO: DatosPersonales = {
  nombre: '', segundoNombre: '', apellidoPaterno: '', apellidoMaterno: '', fechaNacimiento: '', sexo: 'M',
  entidadNacimiento: '', nacionalidadId: '', estadoCivil: '', curp: '', rfc: '', correoElectronico: '', password: '',
  confirmarPassword: '', telefonoMovil: '', telefonoAlternativo: '', ocupacionId: '', empresa: '', rangoIngresoId: '',
}

const CAMPOS_DOMICILIO = new Set<Campo>(PASOS_REGISTRO[4].campos)
const ULTIMO_PASO_FORMULARIO = PASOS_REGISTRO.length - 1
const TITULOS = [...PASOS_REGISTRO.map((p) => p.titulo), 'Autenticador']

const soloDigitos = (v: string) => v.replace(/\D/g, '')
const mayusculas = (v: string) => v.toUpperCase()
const pasoDe = (campo: Campo): number => PASOS_REGISTRO.findIndex((p) => p.campos.includes(campo))

type ExtraTexto = Omit<PropsCampoTexto, 'id' | 'etiqueta' | 'valor' | 'alCambiar'> & { filtro?: (v: string) => string }

/** Barra de avance: "Paso 2 de 6 · CURP y RFC". */
const Avance = ({ paso }: { paso: number }) => (
  <div className="pila-chica">
    <p className="suave chico">Paso {paso + 1} de {TITULOS.length} · <strong>{TITULOS[paso]}</strong></p>
    <div className="avance" aria-hidden="true">
      {TITULOS.map((titulo, i) => <span key={titulo} className={i <= paso ? 'hecho' : undefined} />)}
    </div>
  </div>
)

/**
 * Alta de cliente en pasos. Cada campo avisa en vivo lo que le falta o esta
 * mal desde que se empieza a escribir; "Siguiente" solo avanza si el paso
 * esta completo. La CURP y el RFC se llenan solos con los datos personales
 * (falta la homoclave), y al final se conecta la app de autenticacion.
 */
export default function Registro() {
  const navegar = useNavigate()
  const { avisar, mostrarError } = useAvisos()
  const [datos, setDatos] = useState<DatosPersonales>(VACIO)
  const domicilio = useDomicilio()
  const [paso, setPaso] = useState(0)
  const [tocados, setTocados] = useState<ReadonlySet<Campo>>(new Set())
  const [pasosRevisados, setPasosRevisados] = useState<ReadonlySet<number>>(new Set())
  const [cargando, setCargando] = useState(false)
  const [pasoLogin, setPasoLogin] = useState<PasoLogin | null>(null)
  const catalogos = useCarga(cargarCatalogosRegistro, [])
  const correo = useVerificacionRemota(api.verificarCorreo)
  const curp = useVerificacionRemota(api.verificarCurp)
  const rfc = useVerificacionRemota(api.verificarRfc)

  const completo: DatosRegistro = { ...datos, ...domicilio.datos }
  const errores: Errores = { ...validarRegistro(completo, { colonias: domicilio.colonias }), ...domicilio.errores }
  const remotos: [CampoPersonal, string | null][] = [
    ['correoElectronico', correo.errorPara(datos.correoElectronico.trim())],
    ['curp', curp.errorPara(datos.curp)],
    ['rfc', rfc.errorPara(datos.rfc)],
  ]
  for (const [campo, mensaje] of remotos) {
    if (!errores[campo] && mensaje) errores[campo] = mensaje
  }

  const errorDe = (campo: Campo): string | null => {
    if (CAMPOS_DOMICILIO.has(campo)) return domicilio.errorDe(campo as CampoDomicilio)
    return pasosRevisados.has(pasoDe(campo)) || tocados.has(campo) ? errores[campo] ?? null : null
  }

  const cambiar = (campo: CampoPersonal, valor: string) => {
    setDatos((d) => ({ ...d, [campo]: valor }))
    setTocados((t) => (t.has(campo) ? t : new Set(t).add(campo)))
    if (campo === 'curp' && valor.length === 18) void curp.revisar(valor)
    if (campo === 'rfc' && valor.length === 13) void rfc.revisar(valor)
  }

  /** Al pasar a "CURP y RFC" se llena lo que se puede calcular con los datos personales. */
  const autollenarIdentificacion = () => {
    setDatos((d) => ({
      ...d,
      curp: completarCon(d.curp.toUpperCase(), inicioCurp(d)),
      rfc: completarCon(d.rfc.toUpperCase(), inicioRfc(d)),
    }))
  }

  const registrar = async () => {
    setCargando(true)
    try {
      await api.registrarCliente(cuerpoRegistro(completo))
    } catch (error) {
      mostrarError(error)
      setCargando(false)
      return
    }
    try {
      setPasoLogin(await api.iniciarSesion(completo.correoElectronico.trim(), completo.password))
      setPaso(TITULOS.length - 1)
    } catch {
      avisar('Tu cuenta se creó. Inicia sesión para conectar tu app de autenticación.')
      void navegar('/login', { replace: true })
    } finally {
      setCargando(false)
    }
  }

  const siguiente = (e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault()
    setPasosRevisados((p) => new Set(p).add(paso))
    if (paso === ULTIMO_PASO_FORMULARIO) domicilio.mostrarErrores()
    const primero = PASOS_REGISTRO[paso].campos.find((campo) => errores[campo])
    if (primero) {
      document.getElementById(primero)?.focus()
      return
    }
    if (paso === 0) autollenarIdentificacion()
    if (paso < ULTIMO_PASO_FORMULARIO) setPaso(paso + 1)
    else void registrar()
  }

  const texto = (campo: CampoPersonal, etiqueta: string, { filtro, ...resto }: ExtraTexto = {}) => (
    <CampoTexto
      id={campo}
      etiqueta={etiqueta}
      valor={datos[campo]}
      error={errorDe(campo)}
      alCambiar={(v) => cambiar(campo, filtro ? filtro(v) : v)}
      {...resto}
    />
  )

  const seleccion = (campo: CampoPersonal, etiqueta: string, opciones: [string, string][] | undefined) => (
    <CampoSeleccion
      id={campo}
      etiqueta={etiqueta}
      valor={datos[campo]}
      opciones={opciones ?? []}
      textoVacio={opciones ? undefined : 'Cargando…'}
      error={errorDe(campo)}
      alCambiar={(v) => cambiar(campo, v)}
    />
  )

  const lista = catalogos.datos

  const contenido: ReactNode[] = [
    <div key="personales" className="dos-columnas apilar">
      {texto('nombre', 'Nombre', { autoComplete: 'given-name', max: LIMITES.nombre.max, ayuda: 'De 2 a 64 letras' })}
      {texto('segundoNombre', 'Segundo nombre (opcional)', { autoComplete: 'additional-name', max: LIMITES.nombre.max })}
      {texto('apellidoPaterno', 'Apellido paterno', { autoComplete: 'family-name', max: LIMITES.apellido.max, ayuda: 'De 2 a 50 letras' })}
      {texto('apellidoMaterno', 'Apellido materno', { max: LIMITES.apellido.max, ayuda: 'De 2 a 50 letras' })}
      {texto('fechaNacimiento', 'Fecha de nacimiento', { tipo: 'date', autoComplete: 'bday' })}
      <fieldset className="campo">
        <legend className="etiqueta-campo">Sexo</legend>
        <div className="segmentado">
          {[['M', 'Masculino'], ['F', 'Femenino']].map(([valor, etiqueta]) => (
            <button key={valor} type="button" aria-pressed={datos.sexo === valor} onClick={() => cambiar('sexo', valor)}>
              {etiqueta}
            </button>
          ))}
        </div>
      </fieldset>
      {seleccion('entidadNacimiento', 'Lugar de nacimiento', ENTIDADES)}
      {seleccion('nacionalidadId', 'Nacionalidad', lista?.nacionalidades.map((n) => [String(n.id), n.nombre]))}
      {seleccion('estadoCivil', 'Estado civil', ESTADOS_CIVILES)}
    </div>,
    <div key="identificacion" className="pila">
      <p className="suave">
        Ya llenamos con tus datos la parte que se puede calcular. Completa la <strong>homoclave</strong> (los
        últimos caracteres): está en tu CURP y en tu constancia del SAT.
      </p>
      <div className="dos-columnas apilar">
        {texto('curp', 'CURP', { max: 18, filtro: mayusculas, ayuda: '18 caracteres: escribe los 2 últimos' })}
        {texto('rfc', 'RFC', {
          max: 13, filtro: mayusculas, ayuda: '13 caracteres: escribe los 3 últimos',
          alSalir: () => datos.rfc.length >= 12 && void rfc.revisar(datos.rfc),
        })}
      </div>
    </div>,
    <div key="contacto" className="dos-columnas apilar">
      {texto('correoElectronico', 'Correo electrónico', {
        tipo: 'email', autoComplete: 'email', max: LIMITES.correo, modoTeclado: 'email',
        ayuda: 'Ejemplo: nombre@gmail.com',
        alSalir: () => validarCorreo(datos.correoElectronico) === null && void correo.revisar(datos.correoElectronico.trim()),
      })}
      {texto('telefonoMovil', 'Teléfono móvil', { modoTeclado: 'tel', max: 10, filtro: soloDigitos, autoComplete: 'tel', ayuda: '10 dígitos' })}
      {texto('telefonoAlternativo', 'Teléfono alternativo (opcional)', { modoTeclado: 'tel', max: 10, filtro: soloDigitos })}
      {texto('password', 'Contraseña', { tipo: 'password', autoComplete: 'new-password', ayuda: 'Mínimo 8 caracteres' })}
      {texto('confirmarPassword', 'Confirma tu contraseña', { tipo: 'password', autoComplete: 'new-password' })}
    </div>,
    <div key="empleo" className="dos-columnas apilar">
      {seleccion('ocupacionId', 'Ocupación', lista?.ocupaciones.map((o) => [String(o.id), o.nombre]))}
      {texto('empresa', 'Empresa', { autoComplete: 'organization' })}
      {seleccion('rangoIngresoId', 'Ingreso mensual', lista?.rangos.map((r) => [String(r.id), r.descripcion]))}
    </div>,
    <CamposDomicilio key="domicilio" domicilio={domicilio} />,
  ]

  return (
    <div className="pantalla-centrada" style={{ placeItems: 'start center' }}>
      <div className="pila" style={{ width: '100%', maxWidth: 640, gap: 24 }}>
        <div className="fila-entre">
          <Marca />
          {!pasoLogin && <Link to="/login">Ya tengo cuenta</Link>}
        </div>
        <h1>Crea tu cuenta</h1>
        <Avance paso={paso} />
        {catalogos.error && (
          <p className="error-texto">
            No se pudieron cargar las listas del formulario.{' '}
            <button type="button" className="boton-texto" onClick={catalogos.recargar}>Reintentar</button>
          </p>
        )}

        {pasoLogin ? (
          <PasoAutenticador
            paso={pasoLogin}
            alTerminar={() => {
              avisar('¡Listo! Tu cuenta está protegida y ya puedes pagar.')
              void navegar('/', { replace: true })
            }}
            alVencer={(mensaje) => {
              avisar(mensaje)
              void navegar('/login', { replace: true })
            }}
          />
        ) : (
          <form className="pila" style={{ gap: 24 }} onSubmit={siguiente} noValidate>
            <fieldset className="pila">
              <legend>{TITULOS[paso]}</legend>
              {contenido[paso]}
            </fieldset>
            <div className="dos-columnas">
              <button type="button" className="boton boton-secundario" disabled={paso === 0 || cargando}
                onClick={() => setPaso(paso - 1)}>
                Atrás
              </button>
              <button type="submit" className="boton boton-primario" disabled={cargando}>
                {cargando && <GiradorEnBoton />}
                {!cargando && (paso === ULTIMO_PASO_FORMULARIO ? 'Crear mi cuenta' : 'Siguiente')}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  )
}
