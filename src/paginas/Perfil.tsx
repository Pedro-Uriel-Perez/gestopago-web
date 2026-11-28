import { useEffect, useState, type ReactNode, type SubmitEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../api/servicios'
import { CampoCodigo } from '../componentes/Autenticador'
import { CamposDomicilio } from '../componentes/CamposDomicilio'
import { ConDatos, Dato, GiradorEnBoton } from '../componentes/Comunes'
import { CampoSeleccion, CampoTexto } from '../componentes/Formulario'
import { IconoSalir } from '../componentes/Iconos'
import { useAvisos } from '../contexto/useAvisos'
import { useCarga } from '../hooks/useCarga'
import { DOMICILIO_VACIO, useDomicilio } from '../hooks/useDomicilio'
import { cargarCatalogosRegistro, type CatalogosRegistro } from '../hooks/useRegistro'
import { nombreCompleto, resumenDomicilio, type Cliente } from '../modelos'
import { cuerpoDomicilio, validarCorreo, validarPassword, validarTelefono } from '../validaciones'

type Seccion = 'contacto' | 'correo' | 'empleo' | 'domicilio' | 'password'

const cargarPerfil = async () => {
  const [cliente, catalogos] = await Promise.all([api.obtenerMiPerfil(), cargarCatalogosRegistro()])
  return { cliente, catalogos }
}

const soloDigitos = (v: string) => v.replace(/\D/g, '')

/** Guardar y Cancelar de cada formulario del perfil. */
const FormularioPerfil = ({
  alGuardar,
  alCancelar,
  guardando,
  children,
}: {
  alGuardar: () => void
  alCancelar: () => void
  guardando: boolean
  children: ReactNode
}) => {
  const enviar = (e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault()
    alGuardar()
  }
  return (
    <form className="pila" onSubmit={enviar} noValidate style={{ paddingTop: 12 }}>
      {children}
      <div className="dos-columnas">
        <button type="button" className="boton boton-secundario" onClick={alCancelar} disabled={guardando}>Cancelar</button>
        <button type="submit" className="boton boton-primario" disabled={guardando}>
          {guardando ? <GiradorEnBoton /> : 'Guardar'}
        </button>
      </div>
    </form>
  )
}

/** Guarda con la accion dada y avisa; si falla, muestra el error y se queda en el formulario. */
function useGuardar(alTerminar: () => void) {
  const { avisar, mostrarError } = useAvisos()
  const [guardando, setGuardando] = useState(false)
  const guardar = async (accion: () => Promise<unknown>, mensaje: string) => {
    setGuardando(true)
    try {
      await accion()
      avisar(mensaje)
      alTerminar()
    } catch (e) {
      mostrarError(e)
    } finally {
      setGuardando(false)
    }
  }
  return { guardando, guardar }
}

type PropsFormulario = { cliente: Cliente; alTerminar: () => void; alCancelar: () => void }

const FormContacto = ({ cliente, alTerminar, alCancelar }: PropsFormulario) => {
  const [movil, setMovil] = useState(cliente.telefonoMovil)
  const [alternativo, setAlternativo] = useState(cliente.telefonoAlternativo ?? '')
  const { guardando, guardar } = useGuardar(alTerminar)
  const errores = { movil: validarTelefono(movil), alternativo: validarTelefono(alternativo, true) }
  return (
    <FormularioPerfil guardando={guardando} alCancelar={alCancelar} alGuardar={() => {
      if (errores.movil || errores.alternativo) return
      void guardar(() => api.actualizarContacto({ telefonoMovil: movil, telefonoAlternativo: alternativo || null }),
        'Teléfonos actualizados')
    }}>
      <CampoTexto id="telefonoMovil" etiqueta="Teléfono móvil" valor={movil} modoTeclado="tel" max={10}
        error={errores.movil} alCambiar={(v) => setMovil(soloDigitos(v))} />
      <CampoTexto id="telefonoAlternativo" etiqueta="Teléfono alternativo (opcional)" valor={alternativo}
        modoTeclado="tel" max={10} error={errores.alternativo} alCambiar={(v) => setAlternativo(soloDigitos(v))} />
    </FormularioPerfil>
  )
}

const FormCorreo = ({ cliente, alTerminar, alCancelar }: PropsFormulario) => {
  const [correo, setCorreo] = useState(cliente.correoElectronico)
  const [codigo, setCodigo] = useState('')
  const [intentado, setIntentado] = useState(false)
  const { guardando, guardar } = useGuardar(alTerminar)
  const errorCorreo = validarCorreo(correo)
  const errorCodigo = codigo.length === 6 ? null : 'Escribe los 6 dígitos de tu app'
  return (
    <FormularioPerfil guardando={guardando} alCancelar={alCancelar} alGuardar={() => {
      setIntentado(true)
      if (errorCorreo || errorCodigo) return
      void guardar(() => api.cambiarCorreo(correo.trim(), codigo), 'Correo actualizado')
    }}>
      <CampoTexto id="correoNuevo" etiqueta="Correo nuevo" tipo="email" valor={correo} modoTeclado="email"
        error={errorCorreo} alCambiar={setCorreo} />
      <CampoCodigo valor={codigo} alCambiar={setCodigo} error={intentado ? errorCodigo : null}
        etiqueta="Código de tu app de autenticación" />
    </FormularioPerfil>
  )
}

const FormEmpleo = ({ cliente, catalogos, alTerminar, alCancelar }: PropsFormulario & { catalogos: CatalogosRegistro }) => {
  const [ocupacionId, setOcupacionId] = useState(String(cliente.ocupacionId ?? ''))
  const [empresa, setEmpresa] = useState(cliente.empresa)
  const [rangoIngresoId, setRangoIngresoId] = useState(String(cliente.rangoIngresoId ?? ''))
  const { guardando, guardar } = useGuardar(alTerminar)
  const errores = {
    ocupacion: ocupacionId ? null : 'Elige tu ocupación',
    empresa: empresa.trim() ? null : 'Escribe la empresa donde trabajas',
    rango: rangoIngresoId ? null : 'Elige tu rango de ingreso',
  }
  return (
    <FormularioPerfil guardando={guardando} alCancelar={alCancelar} alGuardar={() => {
      if (errores.ocupacion || errores.empresa || errores.rango) return
      void guardar(() => api.actualizarEmpleo({
        ocupacionId: Number(ocupacionId), empresa: empresa.trim(), rangoIngresoId: Number(rangoIngresoId),
      }), 'Empleo actualizado')
    }}>
      <CampoSeleccion id="ocupacionId" etiqueta="Ocupación" valor={ocupacionId} error={errores.ocupacion}
        opciones={catalogos.ocupaciones.map((o) => [String(o.id), o.nombre])} alCambiar={setOcupacionId} />
      <CampoTexto id="empresa" etiqueta="Empresa" valor={empresa} error={errores.empresa} alCambiar={setEmpresa} />
      <CampoSeleccion id="rangoIngresoId" etiqueta="Ingreso mensual" valor={rangoIngresoId} error={errores.rango}
        opciones={catalogos.rangos.map((r) => [String(r.id), r.descripcion])} alCambiar={setRangoIngresoId} />
    </FormularioPerfil>
  )
}

const FormDomicilio = ({ cliente, alTerminar, alCancelar }: PropsFormulario) => {
  const actual = cliente.domicilio
  const domicilio = useDomicilio(actual ? { ...actual, numeroInterior: actual.numeroInterior ?? '' } : DOMICILIO_VACIO)
  const { guardando, guardar } = useGuardar(alTerminar)
  const { cargarColonias } = domicilio

  // Al abrir el formulario se traen las colonias del codigo postal que ya tiene.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => cargarColonias(), [])

  return (
    <FormularioPerfil guardando={guardando} alCancelar={alCancelar} alGuardar={() => {
      domicilio.mostrarErrores()
      if (Object.keys(domicilio.errores).length > 0) return
      void guardar(() => api.actualizarDomicilio(cuerpoDomicilio(domicilio.datos)), 'Domicilio actualizado')
    }}>
      <CamposDomicilio domicilio={domicilio} />
    </FormularioPerfil>
  )
}

const FormPassword = ({ alTerminar, alCancelar }: Omit<PropsFormulario, 'cliente'>) => {
  const [actual, setActual] = useState('')
  const [nueva, setNueva] = useState('')
  const [confirmar, setConfirmar] = useState('')
  const [codigo, setCodigo] = useState('')
  const [intentado, setIntentado] = useState(false)
  const { guardando, guardar } = useGuardar(alTerminar)
  const errores = {
    actual: actual ? null : 'Escribe tu contraseña actual',
    nueva: validarPassword(nueva),
    confirmar: confirmar === nueva ? null : 'Las contraseñas no coinciden',
    codigo: codigo.length === 6 ? null : 'Escribe los 6 dígitos de tu app',
  }
  const mostrar = (error: string | null, valor: string) => (intentado || valor ? error : null)
  return (
    <FormularioPerfil guardando={guardando} alCancelar={alCancelar} alGuardar={() => {
      setIntentado(true)
      if (Object.values(errores).some(Boolean)) return
      void guardar(() => api.cambiarPassword(actual, nueva, codigo), 'Contraseña actualizada')
    }}>
      <CampoTexto id="passwordActual" etiqueta="Contraseña actual" tipo="password" autoComplete="current-password"
        valor={actual} error={mostrar(errores.actual, actual)} alCambiar={setActual} />
      <CampoTexto id="passwordNueva" etiqueta="Contraseña nueva" tipo="password" autoComplete="new-password"
        valor={nueva} ayuda="Mínimo 8 caracteres" error={mostrar(errores.nueva, nueva)} alCambiar={setNueva} />
      <CampoTexto id="passwordConfirmar" etiqueta="Confirma la contraseña nueva" tipo="password"
        autoComplete="new-password" valor={confirmar} error={mostrar(errores.confirmar, confirmar)} alCambiar={setConfirmar} />
      <CampoCodigo valor={codigo} alCambiar={setCodigo} error={intentado ? errores.codigo : null}
        etiqueta="Código de tu app de autenticación" />
    </FormularioPerfil>
  )
}

/** Una seccion del perfil con su boton "Editar" y su formulario. */
const SeccionPerfil = ({
  titulo,
  resumen,
  abierta,
  alAbrir,
  children,
}: {
  titulo: string
  resumen: ReactNode
  abierta: boolean
  alAbrir: () => void
  children: ReactNode
}) => (
  <section className="tarjeta">
    <div className="fila-entre">
      <h2 style={{ fontSize: 17 }}>{titulo}</h2>
      {!abierta && <button type="button" className="boton-texto" onClick={alAbrir}>Editar</button>}
    </div>
    {abierta ? children : <div className="suave" style={{ paddingTop: 6 }}>{resumen}</div>}
  </section>
)

/**
 * Perfil del cliente: los datos de identidad (no se pueden cambiar) y lo que
 * si puede editar. Correo y contrasena piden el codigo de su app.
 */
export default function Perfil() {
  const navegar = useNavigate()
  const carga = useCarga(cargarPerfil, [])
  const [abierta, setAbierta] = useState<Seccion | null>(null)
  const [saliendo, setSaliendo] = useState(false)

  const cerrarSesion = async () => {
    setSaliendo(true)
    try {
      await api.cerrarSesion()
    } catch {
      // Aunque falle la llamada, la sesion local ya se borro.
    }
    void navegar('/login', { replace: true })
  }

  const terminar = () => {
    setAbierta(null)
    carga.recargar()
  }
  const cancelar = () => setAbierta(null)

  return (
    <div className="pagina pagina-angosta">
      <ConDatos carga={carga}>
        {({ cliente, catalogos }) => (
          <div className="pila" style={{ gap: 16 }}>
            <div className="fila">
              <span className="marca-circulo" style={{ width: 56, height: 56, fontSize: 24 }} aria-hidden="true">
                {cliente.nombre.charAt(0).toUpperCase() || '?'}
              </span>
              <div className="crece">
                <h1 style={{ fontSize: 22 }}>{nombreCompleto(cliente)}</h1>
                <p className="suave">{cliente.correoElectronico}</p>
              </div>
            </div>

            <section className="tarjeta">
              <h2 style={{ fontSize: 17 }}>Datos de identidad</h2>
              <dl className="separada">
                {cliente.cuenta && <Dato etiqueta="Cuenta" valor={cliente.cuenta.numeroCuenta} />}
                <Dato etiqueta="CURP" valor={cliente.curp} />
                <Dato etiqueta="RFC" valor={cliente.rfc} />
                {cliente.nacionalidad && <Dato etiqueta="Nacionalidad" valor={cliente.nacionalidad} />}
              </dl>
              <p className="suave chico">Estos datos no se pueden cambiar.</p>
            </section>

            <SeccionPerfil titulo="Teléfonos" abierta={abierta === 'contacto'} alAbrir={() => setAbierta('contacto')}
              resumen={[cliente.telefonoMovil, cliente.telefonoAlternativo].filter(Boolean).join(' · ')}>
              <FormContacto cliente={cliente} alTerminar={terminar} alCancelar={cancelar} />
            </SeccionPerfil>

            <SeccionPerfil titulo="Correo" abierta={abierta === 'correo'} alAbrir={() => setAbierta('correo')}
              resumen={cliente.correoElectronico}>
              <FormCorreo cliente={cliente} alTerminar={terminar} alCancelar={cancelar} />
            </SeccionPerfil>

            <SeccionPerfil titulo="Empleo" abierta={abierta === 'empleo'} alAbrir={() => setAbierta('empleo')}
              resumen={[cliente.ocupacion, cliente.empresa, cliente.rangoIngreso].filter(Boolean).join(' · ')}>
              <FormEmpleo cliente={cliente} catalogos={catalogos} alTerminar={terminar} alCancelar={cancelar} />
            </SeccionPerfil>

            <SeccionPerfil titulo="Domicilio" abierta={abierta === 'domicilio'} alAbrir={() => setAbierta('domicilio')}
              resumen={cliente.domicilio ? resumenDomicilio(cliente.domicilio) : 'Sin domicilio'}>
              <FormDomicilio cliente={cliente} alTerminar={terminar} alCancelar={cancelar} />
            </SeccionPerfil>

            <SeccionPerfil titulo="Contraseña" abierta={abierta === 'password'} alAbrir={() => setAbierta('password')}
              resumen="Para cambiarla te pediremos el código de tu app de autenticación.">
              <FormPassword alTerminar={terminar} alCancelar={cancelar} />
            </SeccionPerfil>

            <button type="button" className="boton boton-secundario" onClick={cerrarSesion} disabled={saliendo}>
              <IconoSalir tamano={18} /> Cerrar sesión
            </button>
          </div>
        )}
      </ConDatos>
    </div>
  )
}
