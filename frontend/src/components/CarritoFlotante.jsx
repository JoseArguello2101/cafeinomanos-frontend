// #Cris
import { useEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { EVENTO_CARRITO, obtenerCarrito } from '../services/carrito'
import { imagenPorProducto, imagenSegura, pesos } from '../productos'
import './CarritoFlotante.css'

// Páginas donde el cliente elige qué comprar: ahí el carrito lo acompaña al desplazarse.
// Inicio también, porque muestra productos destacados con su botón "Añadir al carro".
function esPaginaDeCompra(ruta) {
  return ruta === '/' || ruta === '/catalogo' || ruta.startsWith('/producto/')
}

// Cuántas líneas se muestran en el panel antes de resumir el resto.
const MAX_LINEAS = 4

/**
 * Carrito flotante en la esquina inferior derecha de Inicio, el catálogo y el detalle de producto.
 * Se queda fijo mientras el cliente baja por la página, para ver su carrito sin volver arriba.
 * Al tocarlo se abre un panel con los productos, el total y los botones para ir al carrito o pagar.
 * No aparece para administradores (no pueden comprar) ni con el carrito vacío.
 */
function CarritoFlotante() {
  const { pathname } = useLocation()
  const [carrito, setCarrito] = useState(null)
  // ruta en la que se abrió el panel: al cambiar de página queda cerrado solo
  const [abiertoEn, setAbiertoEn] = useState(null)
  const abierto = abiertoEn === pathname
  const setAbierto = valor => setAbiertoEn(valor ? pathname : null)
  // al agregar un producto el botón hace una pequeña animación para avisar que cambió
  const [aviso, setAviso] = useState(false)
  const contenedor = useRef(null)
  const unidadesPrevias = useRef(0)

  const usuario = JSON.parse(localStorage.getItem('usuario') || 'null')
  const esAdmin = Boolean(usuario?.es_admin)
  const visiblePorPagina = esPaginaDeCompra(pathname) && !esAdmin

  // carga el carrito y lo vuelve a leer cada vez que alguien lo modifica (EVENTO_CARRITO)
  useEffect(() => {
    if (!visiblePorPagina) return undefined
    const controlador = new AbortController()
    function actualizar() {
      obtenerCarrito(controlador.signal)
        .then(datos => {
          if (datos.total_unidades > unidadesPrevias.current) setAviso(true)
          unidadesPrevias.current = datos.total_unidades
          setCarrito(datos)
        })
        .catch(() => {})
    }
    // igual que el navbar: no se crea un carrito vacío en el backend para visitantes nuevos
    const hayCarrito = Boolean(localStorage.getItem('cart_session_id') || localStorage.getItem('token'))
    if (hayCarrito) actualizar()
    window.addEventListener(EVENTO_CARRITO, actualizar)
    return () => {
      controlador.abort()
      window.removeEventListener(EVENTO_CARRITO, actualizar)
    }
  }, [visiblePorPagina])

  // la animación de aviso dura un momento
  useEffect(() => {
    if (!aviso) return undefined
    const temporizador = setTimeout(() => setAviso(false), 700)
    return () => clearTimeout(temporizador)
  }, [aviso])

  // el panel se cierra con Escape o al hacer clic fuera de él
  useEffect(() => {
    if (!abierto) return undefined
    function alTeclear(evento) { if (evento.key === 'Escape') setAbiertoEn(null) }
    function alClic(evento) {
      if (contenedor.current && !contenedor.current.contains(evento.target)) setAbiertoEn(null)
    }
    document.addEventListener('keydown', alTeclear)
    document.addEventListener('mousedown', alClic)
    return () => {
      document.removeEventListener('keydown', alTeclear)
      document.removeEventListener('mousedown', alClic)
    }
  }, [abierto])

  const unidades = carrito?.total_unidades || 0
  if (!visiblePorPagina || unidades === 0) return null

  const lineas = carrito.items.slice(0, MAX_LINEAS)
  const restantes = carrito.items.length - lineas.length

  return (
    <div className="carrito-flotante" ref={contenedor}>
      {abierto && (
        <div className="carrito-flotante-panel" id="carrito-flotante-panel" role="dialog" aria-label="Resumen de tu carrito">
          <div className="carrito-flotante-cabecera">
            <strong>Tu carrito</strong>
            <span>{unidades} {unidades === 1 ? 'unidad' : 'unidades'}</span>
          </div>
          <ul className="carrito-flotante-lista">
            {lineas.map(item => (
              <li key={item.id ?? item.producto_id}>
                <img
                  src={imagenSegura(item.imagen_url, { nombre: item.nombre })}
                  alt=""
                  onError={evento => { evento.currentTarget.onerror = null; evento.currentTarget.src = imagenPorProducto({ nombre: item.nombre }) }}
                />
                <span className="carrito-flotante-nombre">{item.cantidad} × {item.nombre}</span>
                <span className="carrito-flotante-precio">{pesos.format(item.subtotal)}</span>
              </li>
            ))}
          </ul>
          {restantes > 0 && (
            <p className="carrito-flotante-mas">y {restantes} {restantes === 1 ? 'producto más' : 'productos más'}</p>
          )}
          <div className="carrito-flotante-total">
            <span>Total</span>
            <strong>{pesos.format(carrito.total)}</strong>
          </div>
          <div className="carrito-flotante-acciones">
            <Link to="/carrito" className="carrito-flotante-boton">Ver carrito</Link>
            <button type="button" className="carrito-flotante-boton carrito-flotante-boton--secundario" onClick={() => setAbierto(false)}>
              Seguir comprando
            </button>
          </div>
        </div>
      )}

      {/* Botón redondo fijo abajo a la derecha: muestra las unidades y abre o cierra el panel. */}
      <button
        type="button"
        className={`carrito-flotante-icono${aviso ? ' carrito-flotante-icono--aviso' : ''}`}
        onClick={() => setAbierto(!abierto)}
        aria-expanded={abierto}
        aria-controls="carrito-flotante-panel"
        aria-label={`${abierto ? 'Cerrar' : 'Ver'} carrito, ${unidades} ${unidades === 1 ? 'unidad' : 'unidades'}, total ${pesos.format(carrito.total)}`}
      >
        <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
          <path d="M0 1.5A.5.5 0 0 1 .5 1H2a.5.5 0 0 1 .485.379L2.89 3H14.5a.5.5 0 0 1 .491.592l-1.5 8A.5.5 0 0 1 13 12H4a.5.5 0 0 1-.491-.408L2.01 3.607 1.61 2H.5a.5.5 0 0 1-.5-.5M3.102 4l1.313 7h8.17l1.313-7zM5 12a2 2 0 1 0 0 4 2 2 0 0 0 0-4m7 0a2 2 0 1 0 0 4 2 2 0 0 0 0-4m-7 1a1 1 0 1 1 0 2 1 1 0 0 1 0-2m7 0a1 1 0 1 1 0 2 1 1 0 0 1 0-2" />
        </svg>
        <span className="carrito-flotante-badge" aria-hidden="true">{unidades}</span>
        <span className="carrito-flotante-resumen" aria-hidden="true">{pesos.format(carrito.total)}</span>
      </button>
    </div>
  )
}

export default CarritoFlotante
