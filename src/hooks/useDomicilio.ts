import { useState } from 'react'
import type { CodigoPostalInfo } from '../modelos'
import { esMexico, validarDomicilio, type CampoDomicilio, type DatosDomicilio, type Errores } from '../validaciones'
import { useCodigoPostal, type ConsultaCodigoPostal } from './useRegistro'

export const DOMICILIO_VACIO: DatosDomicilio = {
  pais: 'México', codigoPostal: '', colonia: '', municipio: '', estado: '', calle: '', numeroExterior: '', numeroInterior: '',
}

/** Las colonias contra las que se valida: null si se escriben a mano. */
export const coloniasValidas = (enMexico: boolean, consulta: ConsultaCodigoPostal): string[] | null => {
  if (!enMexico || consulta.fase === 'sin-catalogo') return null
  return consulta.fase === 'encontrado' ? consulta.info.colonias.map((c) => c.nombre) : []
}

/**
 * Estado del bloque de domicilio (registro y perfil): en Mexico el codigo
 * postal se busca en el catalogo de Correos de Mexico, que llena estado y
 * municipio y da la lista de colonias.
 */
export function useDomicilio(inicial: DatosDomicilio = DOMICILIO_VACIO) {
  const [datos, setDatos] = useState<DatosDomicilio>(inicial)
  const [tocados, setTocados] = useState<ReadonlySet<CampoDomicilio>>(new Set())
  const [mostrarTodos, setMostrarTodos] = useState(false)
  const { consulta, buscar, olvidar } = useCodigoPostal()

  const enMexico = esMexico(datos.pais)
  const colonias = coloniasValidas(enMexico, consulta)
  const errores: Errores = validarDomicilio(datos, colonias)
  if (enMexico && consulta.fase === 'no-existe') {
    errores.codigoPostal = 'Ese código postal no existe en el catálogo de Correos de México'
  }

  const errorDe = (campo: CampoDomicilio): string | null =>
    mostrarTodos || tocados.has(campo) ? errores[campo] ?? null : null

  const cambiar = (campo: CampoDomicilio, valor: string) => {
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

  /** Para editar un domicilio que ya tiene codigo postal: trae sus colonias sin borrar la elegida. */
  const cargarColonias = () => {
    if (enMexico && datos.codigoPostal.length === 5) void buscar(datos.codigoPostal)
  }

  return {
    datos,
    errores,
    errorDe,
    enMexico,
    consulta,
    colonias,
    cambiar,
    cambiarCodigoPostal,
    cambiarPais,
    cargarColonias,
    mostrarErrores: () => setMostrarTodos(true),
    reiniciar: (nuevo: DatosDomicilio) => {
      setDatos(nuevo)
      setTocados(new Set())
      setMostrarTodos(false)
    },
  }
}

export type EstadoDomicilio = ReturnType<typeof useDomicilio>
