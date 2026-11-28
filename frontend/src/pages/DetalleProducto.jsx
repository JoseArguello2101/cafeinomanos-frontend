import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { pesos, moneda, estadoProducto } from '../productos'
import { listarCatalogo } from '../services/productos'
import AgregarAlCarrito from '../components/AgregarAlCarrito'
import GaleriaProducto from '../components/GaleriaProducto'
import './Catalogo.css'

function DetalleProducto() {
  const { id } = useParams()
  const usuario = JSON.parse(localStorage.getItem('usuario') || 'null')
  // El catálogo se pagina en el cliente, así que un producto de la página 9 no
  // está en los primeros 50 del contexto global. Se busca en el catálogo completo.
  const [producto, setProducto] = useState(null)
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')
  const [revision, setRevision] = useState(0)

  useEffect(() => {
    const controlador = new AbortController()
    listarCatalogo(controlador.signal)
      .then(lista => {
        setProducto(lista.find(item => String(item.id) === String(id)) || null)
        setError('')
      })
      .catch(motivo => { if (motivo.name !== 'AbortError') setError(motivo.message) })
      .finally(() => { if (!controlador.signal.aborted) setCargando(false) })
    return () => controlador.abort()
  }, [id, revision])

  function recargar() {
    setCargando(true)
    setRevision(actual => actual + 1)
  }

  if (cargando) return <section className="catalogo catalogo-vacio"><h1>Cargando producto…</h1></section>
  if (error) return <section className="catalogo catalogo-vacio"><h1>No pudimos cargar el producto</h1><p>{error}</p><button type="button" onClick={recargar}>Reintentar</button><Link className="catalogo-primario" to="/catalogo">Volver al catálogo</Link></section>
  if (!producto) return <section className="catalogo catalogo-vacio"><h1>Producto no encontrado</h1><p>El producto solicitado no existe o no está disponible en este catálogo.</p><Link className="catalogo-primario" to="/catalogo">Volver al catálogo</Link></section>

  const estado = estadoProducto(producto)

  return (
    <section className="catalogo" aria-labelledby="detalle-titulo">
      <Link className="catalogo-primario" to="/catalogo">← Volver al catálogo</Link>

      <article className="catalogo-detalle">
        <GaleriaProducto key={producto.id} producto={producto} />
        <div>
          <p className="eyebrow">{producto.categoria}</p>
          <h1 id="detalle-titulo">{producto.nombre}</h1>
          <p>{producto.descripcion}</p>
          <strong className="detalle-precio">{pesos.format(producto.precio)} <small>{producto.moneda || moneda.codigo}</small></strong>
          <p className={`detalle-estado detalle-estado-${estado.tipo}`} role="status">{estado.etiqueta}</p>
          {estado.tipo === 'inactivo' && <p className="catalogo-demo">Este producto no se encuentra activo y no puede comprarse por ahora.</p>}

          <AgregarAlCarrito producto={{ ...producto, disponible: estado.disponible }} controlCantidad />

          {/* Enlace para administradores */}
          {usuario?.es_admin && (
            <Link
              className="catalogo-primario"
              to={`/admin/productos?editar=${encodeURIComponent(producto.id)}`}
            >
              Editar producto
            </Link>
          )}
        </div>
      </article>
    </section>
  )
}

export default DetalleProducto
