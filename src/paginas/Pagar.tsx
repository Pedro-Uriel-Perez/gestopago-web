import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { obtenerCatalogo } from '../api/catalogo'
import { ConDatos, LogoProveedor } from '../componentes/Comunes'
import { IconoBuscar, IconoCelular, IconoRayo } from '../componentes/Iconos'
import { dinero } from '../formato'
import { useCarga } from '../hooks/useCarga'
import { esPagoDeServicio, precioFijo, type Producto } from '../modelos'

type Tipo = 'recargas' | 'servicios'

/**
 * Catalogo de recargas y pagos de servicio, obtenido del backend (que lo
 * sincroniza de GestoPago), con el logotipo de cada proveedor y su categoria.
 */
export default function Pagar() {
  const carga = useCarga(() => obtenerCatalogo(), [])
  const [tipo, setTipo] = useState<Tipo>('recargas')
  const [categoria, setCategoria] = useState<string | null>(null)
  const [busqueda, setBusqueda] = useState('')

  const delTipo = useMemo(
    () => (carga.datos ?? []).filter((p) => (tipo === 'servicios') === esPagoDeServicio(p)),
    [carga.datos, tipo],
  )
  const categorias = useMemo(() => [...new Set(delTipo.map((p) => p.categoria))].sort((a, b) => a.localeCompare(b)), [delTipo])
  const filtrados = useMemo(() => {
    const texto = busqueda.trim().toLowerCase()
    return delTipo.filter(
      (p) =>
        (categoria === null || p.categoria === categoria) &&
        (!texto || p.nombreProducto.toLowerCase().includes(texto) || p.nombreServicio.toLowerCase().includes(texto)),
    )
  }, [delTipo, categoria, busqueda])

  const cambiarTipo = (nuevo: Tipo) => {
    setTipo(nuevo)
    setCategoria(null)
  }

  return (
    <div className="pagina pila">
      <h1>Pagar</h1>
      <fieldset className="segmentado" style={{ maxWidth: 420 }}>
        <legend className="sr-only">Tipo de producto</legend>
        <button type="button" aria-pressed={tipo === 'recargas'} onClick={() => cambiarTipo('recargas')}>
          <IconoCelular tamano={18} /> Recargas y tarjetas
        </button>
        <button type="button" aria-pressed={tipo === 'servicios'} onClick={() => cambiarTipo('servicios')}>
          <IconoRayo tamano={18} /> Servicios
        </button>
      </fieldset>
      <div className="campo">
        <label htmlFor="buscar" className="sr-only">Buscar compañía o producto</label>
        <div className="campo-con-boton">
          <input
            id="buscar"
            type="search"
            placeholder="Buscar compañía o producto"
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
          />
          <span aria-hidden="true" style={{ position: 'absolute', right: 16, top: 14, color: 'var(--texto-suave)' }}>
            <IconoBuscar tamano={20} />
          </span>
        </div>
      </div>
      {categorias.length > 1 && (
        <fieldset className="chips">
          <legend className="sr-only">Categoría</legend>
          {[null, ...categorias].map((c) => (
            <button key={c ?? 'todas'} type="button" className="chip" aria-pressed={categoria === c} onClick={() => setCategoria(c)}>
              {c ?? 'Todas'}
            </button>
          ))}
        </fieldset>
      )}
      <ConDatos carga={carga}>{() => <ListaProductos productos={filtrados} />}</ConDatos>
    </div>
  )
}

const ListaProductos = ({ productos }: { productos: Producto[] }) => {
  if (productos.length === 0) {
    return <p className="suave centro" style={{ padding: '40px 0' }}>No hay productos con ese filtro</p>
  }
  return (
    <>
      <p className="suave chico" aria-live="polite">{productos.length} productos</p>
      <ul className="lista">
        {productos.map((p) => {
          const precio = precioFijo(p)
          return (
            <li key={p.idProducto}>
              <Link to={`/pagar/${p.idProducto}`} className="item-lista">
                <LogoProveedor url={p.logoUrl} respaldo={esPagoDeServicio(p) ? <IconoRayo /> : <IconoCelular />} />
                <span className="crece">
                  <span className="recortar" style={{ display: 'block', fontWeight: 500 }}>{p.nombreProducto}</span>
                  <span className="recortar suave chico" style={{ display: 'block' }}>
                    {p.nombreServicio} · {p.categoria}
                  </span>
                </span>
                <strong className={precio === null ? 'suave' : undefined}>
                  {precio === null ? 'Monto libre' : dinero(precio)}
                </strong>
              </Link>
            </li>
          )
        })}
      </ul>
    </>
  )
}
