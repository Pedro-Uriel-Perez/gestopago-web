import { useState, type SubmitEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { api } from '../api/servicios'
import { GiradorEnBoton, Marca } from '../componentes/Comunes'
import { CampoSeleccion, CampoTexto, type PropsCampoTexto } from '../componentes/Formulario'
import { useAvisos } from '../contexto/useAvisos'
import { useCarga } from '../hooks/useCarga'
import {
  cargarCatalogosRegistro,
  useCodigoPostal,
  useVerificacionCorreo,
  type ConsultaCodigoPostal,
} from '../hooks/useRegistro'
import type { CodigoPostalInfo, Colonia } from '../modelos'
import {
  LIMITES,
  cuerpoRegistro,
  esMexico,
  validarCorreo,
  validarRegistro,
  type Campo,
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

const VACIO: DatosRegistro = {
  nombre: '', segundoNombre: '', apellidoPaterno: '', apellidoMaterno: '', fechaNacimiento: '',
  curp: '', rfc: '', sexo: 'M', nacionalidadId: '', estadoCivil: '', correoElectronico: '',
  password: '', confirmarPassword: '', telefonoMovil: '', telefonoAlternativo: '', ocupacionId: '',
  empresa: '', rangoIngresoId: '', calle: '', numeroExterior: '', numeroInterior: '', colonia: '',
  municipio: '', estado: '', codigoPostal: '', pais: 'México',
}

/** En el orden en que aparecen, para llevar el foco al primero con error. */
const ORDEN: Campo[] = [
  'nombre', 'segundoNombre', 'apellidoPaterno', 'apellidoMaterno', 'fechaNacimiento', 'sexo',
  'nacionalidadId', 'estadoCivil', 'curp', 'rfc', 'correoElectronico', 'telefonoMovil', 'password',
  'confirmarPassword', 'telefonoAlternativo', 'ocupacionId', 'empresa', 'rangoIngresoId', 'pais',
  'codigoPostal', 'colonia', 'municipio', 'estado', 'calle', 'numeroExterior', 'numeroInterior',
]

/** Las colonias contra las que se valida: null si se escriben a mano. */
const coloniasValidas = (enMexico: boolean, consulta: ConsultaCodigoPostal): string[] | null => {
  if (!enMexico || consulta.fase === 'sin-catalogo') return null
  return consulta.fase === 'encontrado' ? consulta.info.colonias.map((c) => c.nombre) : []
}

const textoColoniaVacia = (consulta: ConsultaCodigoPostal): string => {
  if (consulta.fase === 'buscando') return 'Buscando colonias…'
  return consulta.fase === 'encontrado' ? 'Elige tu colonia' : 'Primero escribe tu código postal'
}

const ayudaCodigoPostal = (enMexico: boolean, consulta: ConsultaCodigoPostal): string => {
  if (consulta.fase === 'buscando') return 'Buscando en el catálogo de Correos de México…'
  if (consulta.fase === 'encontrado') return `${consulta.info.municipio}, ${consulta.info.estado}`
  if (consulta.fase === 'sin-catalogo') return 'No pudimos consultar el catálogo; escribe tu colonia, municipio y estado'
  return enMexico ? '5 dígitos' : 'De 5 a 10 dígitos'
}

const nombreColonia = (c: Colonia): string => (c.tipo && c.tipo !== 'Colonia' ? `${c.nombre} (${c.tipo})` : c.nombre)

const soloDigitos = (v: string) => v.replace(/\D/g, '')
const mayusculas = (v: string) => v.toUpperCase()

type ExtraTexto = Omit<PropsCampoTexto, 'id' | 'etiqueta' | 'valor' | 'alCambiar'> & { filtro?: (v: string) => string }

/**
 * Alta de cliente (onboarding). Cada campo avisa en vivo lo que le falta o
 * esta mal desde que se empieza a escribir en el; los que no se han tocado
 * se revisan al enviar.
 */
export default function Registro() {
  const navegar = useNavigate()
  const { avisar, mostrarError } = useAvisos()
  const [datos, setDatos] = useState<DatosRegistro>(VACIO)
  const [tocados, setTocados] = useState<ReadonlySet<Campo>>(new Set())
  const [enviado, setEnviado] = useState(false)
  const [cargando, setCargando] = useState(false)
  const catalogos = useCarga(cargarCatalogosRegistro, [])
  const { consulta, buscar, olvidar } = useCodigoPostal()
  const correo = useVerificacionCorreo()

  const enMexico = esMexico(datos.pais)
  const colonias = coloniasValidas(enMexico, consulta)
  const errores: Errores = validarRegistro(datos, { colonias })
  if (enMexico && consulta.fase === 'no-existe') {
    errores.codigoPostal = 'Ese código postal no existe en el catálogo de Correos de México'
  }
  const errorCorreoRemoto = correo.errorPara(datos.correoElectronico.trim())
  if (!errores.correoElectronico && errorCorreoRemoto) errores.correoElectronico = errorCorreoRemoto

  const errorDe = (campo: Campo): string | null => (enviado || tocados.has(campo) ? errores[campo] ?? null : null)

  const cambiar = (campo: Campo, valor: string) => {
    setDatos((d) => ({ ...d, [campo]: valor }))
    setTocados((t) => (t.has(campo) ? t : new Set(t).add(campo)))
  }

  const aplicarCatalogo = (info: CodigoPostalInfo | null) => {
    if (!info) return
    setDatos((d) => ({
      ...d,
      municipio: info.municipio,
      estado: info.estado,
      colonia: info.colonias.length === 1 ? info.colonias[0].nombre : '',
    }))
  }

  const cambiarCodigoPostal = (valor: string) => {
    cambiar('codigoPostal', valor)
    if (!enMexico) return
    setDatos((d) => ({ ...d, colonia: '', municipio: '', estado: '' }))
    void buscar(valor).then(aplicarCatalogo)
  }

  const cambiarPais = (valor: string) => {
    cambiar('pais', valor)
    if (esMexico(valor) === enMexico) return
    const codigo = datos.codigoPostal.slice(0, 5)
    setDatos((d) => ({ ...d, codigoPostal: codigo, colonia: '', municipio: '', estado: '' }))
    if (esMexico(valor)) void buscar(codigo).then(aplicarCatalogo)
    else olvidar()
  }

  const revisarCorreo = () => {
    const valor = datos.correoElectronico.trim()
    if (validarCorreo(valor) === null) void correo.verificar(valor)
  }

  const registrar = async (e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault()
    setEnviado(true)
    const primero = ORDEN.find((campo) => errores[campo])
    if (primero) {
      document.getElementById(primero)?.focus()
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

  /** Un campo de texto con su valor, su error en vivo y su manejador. */
  const texto = (campo: Campo, etiqueta: string, { filtro, ...resto }: ExtraTexto = {}) => (
    <CampoTexto
      id={campo}
      etiqueta={etiqueta}
      valor={datos[campo]}
      error={errorDe(campo)}
      alCambiar={(v) => cambiar(campo, filtro ? filtro(v) : v)}
      {...resto}
    />
  )

  /** Una lista de un catalogo del backend (vacia mientras carga). */
  const seleccion = (campo: Campo, etiqueta: string, opciones: [string, string][] | undefined) => (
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

  return (
    <div className="pantalla-centrada" style={{ placeItems: 'start center' }}>
      <form className="pila" style={{ width: '100%', maxWidth: 640, gap: 28 }} onSubmit={registrar} noValidate>
        <div className="fila-entre">
          <Marca />
          <Link to="/login">Ya tengo cuenta</Link>
        </div>
        <h1>Crea tu cuenta</h1>
        {catalogos.error && (
          <p className="error-texto">
            No se pudieron cargar las listas del formulario.{' '}
            <button type="button" className="boton-texto" onClick={catalogos.recargar}>Reintentar</button>
          </p>
        )}

        <fieldset className="pila">
          <legend>Datos personales</legend>
          <div className="dos-columnas apilar">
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
            {seleccion('nacionalidadId', 'Nacionalidad', lista?.nacionalidades.map((n) => [String(n.id), n.nombre]))}
            {seleccion('estadoCivil', 'Estado civil', ESTADOS_CIVILES)}
            {texto('curp', 'CURP', { max: 18, filtro: mayusculas, ayuda: '18 caracteres' })}
            {texto('rfc', 'RFC', { max: 13, filtro: mayusculas, ayuda: '12 o 13 caracteres' })}
          </div>
        </fieldset>

        <fieldset className="pila">
          <legend>Contacto y acceso</legend>
          <div className="dos-columnas apilar">
            {texto('correoElectronico', 'Correo electrónico', {
              tipo: 'email', autoComplete: 'email', max: LIMITES.correo, modoTeclado: 'email',
              ayuda: 'Ejemplo: nombre@gmail.com', alSalir: revisarCorreo,
            })}
            {texto('telefonoMovil', 'Teléfono móvil', { modoTeclado: 'tel', max: 10, filtro: soloDigitos, autoComplete: 'tel', ayuda: '10 dígitos' })}
            {texto('password', 'Contraseña', { tipo: 'password', autoComplete: 'new-password', ayuda: 'Mínimo 8 caracteres' })}
            {texto('confirmarPassword', 'Confirma tu contraseña', { tipo: 'password', autoComplete: 'new-password' })}
            {texto('telefonoAlternativo', 'Teléfono alternativo (opcional)', { modoTeclado: 'tel', max: 10, filtro: soloDigitos })}
          </div>
        </fieldset>

        <fieldset className="pila">
          <legend>Trabajo</legend>
          <div className="dos-columnas apilar">
            {seleccion('ocupacionId', 'Ocupación', lista?.ocupaciones.map((o) => [String(o.id), o.nombre]))}
            {texto('empresa', 'Empresa', { autoComplete: 'organization' })}
            {seleccion('rangoIngresoId', 'Ingreso mensual', lista?.rangos.map((r) => [String(r.id), r.descripcion]))}
          </div>
        </fieldset>

        <fieldset className="pila">
          <legend>Domicilio</legend>
          <div className="dos-columnas apilar">
            <CampoTexto
              id="pais"
              etiqueta="País"
              valor={datos.pais}
              autoComplete="country-name"
              error={errorDe('pais')}
              alCambiar={cambiarPais}
            />
            <CampoTexto
              id="codigoPostal"
              etiqueta="Código postal"
              valor={datos.codigoPostal}
              modoTeclado="numeric"
              autoComplete="postal-code"
              max={enMexico ? 5 : LIMITES.codigoPostal.max}
              ayuda={ayudaCodigoPostal(enMexico, consulta)}
              error={errorDe('codigoPostal')}
              alCambiar={(v) => cambiarCodigoPostal(soloDigitos(v))}
            />
            {colonias === null ? (
              <>
                {texto('colonia', 'Colonia')}
                {texto('municipio', 'Municipio o alcaldía', { autoComplete: 'address-level2' })}
                {texto('estado', 'Estado', { autoComplete: 'address-level1' })}
              </>
            ) : (
              <>
                <CampoSeleccion
                  id="colonia"
                  etiqueta="Colonia"
                  valor={datos.colonia}
                  opciones={(consulta.fase === 'encontrado' ? consulta.info.colonias : []).map((c) => [c.nombre, nombreColonia(c)])}
                  textoVacio={textoColoniaVacia(consulta)}
                  deshabilitado={consulta.fase !== 'encontrado'}
                  error={errorDe('colonia')}
                  alCambiar={(v) => cambiar('colonia', v)}
                />
                {texto('municipio', 'Municipio o alcaldía', { soloLectura: true, ayuda: 'Según tu código postal' })}
                {texto('estado', 'Estado', { soloLectura: true, ayuda: 'Según tu código postal' })}
              </>
            )}
            {texto('calle', 'Calle', { autoComplete: 'address-line1', max: LIMITES.calle.max, ayuda: 'De 3 a 63 caracteres' })}
            {texto('numeroExterior', 'Núm. exterior')}
            {texto('numeroInterior', 'Núm. interior (opcional)')}
          </div>
        </fieldset>

        <button type="submit" className="boton boton-primario boton-ancho" disabled={cargando}>
          {cargando ? <GiradorEnBoton /> : 'Crear mi cuenta'}
        </button>
      </form>
    </div>
  )
}
