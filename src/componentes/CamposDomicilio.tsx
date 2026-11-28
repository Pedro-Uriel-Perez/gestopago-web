import type { EstadoDomicilio } from '../hooks/useDomicilio'
import type { ConsultaCodigoPostal } from '../hooks/useRegistro'
import type { Colonia } from '../modelos'
import { LIMITES } from '../validaciones'
import { CampoSeleccion, CampoTexto } from './Formulario'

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

/** Los campos del domicilio (registro y perfil). */
export const CamposDomicilio = ({ domicilio: d }: { domicilio: EstadoDomicilio }) => {
  const texto = (campo: 'colonia' | 'municipio' | 'estado' | 'calle' | 'numeroExterior' | 'numeroInterior',
    etiqueta: string, extra: { soloLectura?: boolean; ayuda?: string; max?: number; autoComplete?: string } = {}) => (
    <CampoTexto
      id={campo}
      etiqueta={etiqueta}
      valor={d.datos[campo]}
      error={d.errorDe(campo)}
      alCambiar={(v) => d.cambiar(campo, v)}
      {...extra}
    />
  )

  return (
    <div className="dos-columnas apilar">
      <CampoTexto id="pais" etiqueta="País" valor={d.datos.pais} autoComplete="country-name"
        error={d.errorDe('pais')} alCambiar={d.cambiarPais} />
      <CampoTexto
        id="codigoPostal"
        etiqueta="Código postal"
        valor={d.datos.codigoPostal}
        modoTeclado="numeric"
        autoComplete="postal-code"
        max={d.enMexico ? 5 : LIMITES.codigoPostal.max}
        ayuda={ayudaCodigoPostal(d.enMexico, d.consulta)}
        error={d.errorDe('codigoPostal')}
        alCambiar={(v) => d.cambiarCodigoPostal(soloDigitos(v))}
      />
      {d.colonias === null ? (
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
            valor={d.datos.colonia}
            opciones={(d.consulta.fase === 'encontrado' ? d.consulta.info.colonias : []).map((c) => [c.nombre, nombreColonia(c)])}
            textoVacio={textoColoniaVacia(d.consulta)}
            deshabilitado={d.consulta.fase !== 'encontrado'}
            error={d.errorDe('colonia')}
            alCambiar={(v) => d.cambiar('colonia', v)}
          />
          {texto('municipio', 'Municipio o alcaldía', { soloLectura: true, ayuda: 'Según tu código postal' })}
          {texto('estado', 'Estado', { soloLectura: true, ayuda: 'Según tu código postal' })}
        </>
      )}
      {texto('calle', 'Calle', { autoComplete: 'address-line1', max: LIMITES.calle.max, ayuda: 'De 3 a 63 caracteres' })}
      {texto('numeroExterior', 'Núm. exterior')}
      {texto('numeroInterior', 'Núm. interior (opcional)')}
    </div>
  )
}
