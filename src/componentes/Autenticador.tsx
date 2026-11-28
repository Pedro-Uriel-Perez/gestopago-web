import { useState, type SubmitEvent } from 'react'
import { api } from '../api/servicios'
import { secretoLegible, type PasoLogin } from '../modelos'
import { GiradorEnBoton } from './Comunes'

/** El codigo de 6 digitos de la app de autenticacion. */
export const CampoCodigo = ({
  valor,
  alCambiar,
  error,
  deshabilitado = false,
  etiqueta = 'Código de 6 dígitos',
}: {
  valor: string
  alCambiar: (valor: string) => void
  error?: string | null
  deshabilitado?: boolean
  etiqueta?: string
}) => (
  <div className="campo">
    <label htmlFor="codigo-2fa">{etiqueta}</label>
    <input
      id="codigo-2fa"
      className="pin-input"
      inputMode="numeric"
      autoComplete="one-time-code"
      maxLength={6}
      placeholder="••••••"
      value={valor}
      disabled={deshabilitado}
      onChange={(e) => alCambiar(e.target.value.replace(/\D/g, ''))}
      aria-invalid={Boolean(error)}
      aria-describedby={error ? 'error-codigo-2fa' : 'ayuda-codigo-2fa'}
    />
    {error ? (
      <span id="error-codigo-2fa" className="error-campo">{error}</span>
    ) : (
      <span id="ayuda-codigo-2fa" className="ayuda">Ábrelo en tu app de autenticación; cambia cada 30 segundos.</span>
    )}
  </div>
)

/** Primera vez: como conectar la app con el QR (o la clave escrita a mano). */
const ConectarApp = ({ paso }: { paso: PasoLogin }) => {
  const [copiado, setCopiado] = useState(false)
  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(paso.secreto ?? '')
      setCopiado(true)
    } catch {
      setCopiado(false)
    }
  }
  return (
    <div className="pila">
      <div>
        <h2>Protege tu cuenta</h2>
        <p className="suave">Cada vez que entres o pagues te pediremos un código de tu celular.</p>
      </div>
      <ol className="pasos-instrucciones">
        <li>Instala <strong>Google Authenticator</strong> (o Microsoft Authenticator) en tu celular.</li>
        <li>En la app toca <strong>+</strong> y luego <strong>Escanear código QR</strong>.</li>
        <li>Escanea este código y escribe abajo los 6 dígitos que aparecen para GestoPago.</li>
      </ol>
      {paso.qr && <img className="qr-2fa" src={paso.qr} alt="Código QR para conectar tu app de autenticación" />}
      {paso.secreto && (
        <div className="tarjeta pila-chica">
          <p className="suave chico">¿No puedes escanearlo? Agrega una cuenta con esta clave:</p>
          <p className="clave-2fa">{secretoLegible(paso.secreto)}</p>
          <div className="fila">
            <button type="button" className="boton-texto" onClick={() => void copiar()}>
              {copiado ? 'Clave copiada' : 'Copiar clave'}
            </button>
            {paso.uriOtpauth && <a href={paso.uriOtpauth} className="boton-texto">Abrir en la app (desde el celular)</a>}
          </div>
        </div>
      )}
    </div>
  )
}

/**
 * Segundo paso del inicio de sesion: el codigo de la app de autenticacion
 * (y, la primera vez, conectarla con el QR). Si el primer paso ya vencio,
 * regresa al cliente a escribir su contrasena.
 */
export const PasoAutenticador = ({
  paso,
  alTerminar,
  alVencer,
}: {
  paso: PasoLogin
  alTerminar: () => void
  alVencer: (mensaje: string) => void
}) => {
  const [codigo, setCodigo] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)

  const confirmar = async (e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (codigo.length !== 6) {
      setError('Escribe los 6 dígitos')
      return
    }
    setEnviando(true)
    try {
      await api.completarInicioSesion(paso.tokenTemporal, codigo)
      alTerminar()
    } catch (err) {
      const mensaje = err instanceof Error ? err.message : String(err)
      if (mensaje.includes('vencio')) {
        alVencer(mensaje)
      } else {
        setError(mensaje)
        setCodigo('')
      }
    } finally {
      setEnviando(false)
    }
  }

  return (
    <form className="pila" onSubmit={confirmar} noValidate>
      {paso.paso === 'CONFIGURAR_2FA' ? (
        <ConectarApp paso={paso} />
      ) : (
        <div>
          <h2>Código de verificación</h2>
          <p className="suave">Abre tu app de autenticación y escribe el código de GestoPago.</p>
        </div>
      )}
      <CampoCodigo valor={codigo} alCambiar={setCodigo} error={error} deshabilitado={enviando} />
      <button type="submit" className="boton boton-primario boton-ancho" disabled={enviando || codigo.length !== 6}>
        {enviando ? <GiradorEnBoton /> : 'Confirmar'}
      </button>
    </form>
  )
}
