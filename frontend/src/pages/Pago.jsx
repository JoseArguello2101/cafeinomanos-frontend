import { useEffect, useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { pesos } from '../productos'
import { EVENTO_CARRITO, validarCarrito } from '../services/carrito'
import { crearPedido, esModoInvitado } from '../services/pedido'
import { EVENTO_PRODUCTOS } from '../services/productos'
import EstadoOrden from '../components/EstadoOrden'
import './Pago.css'
import { mapearErroresPedidoBackend, validarDatosEntrega } from '../utils/checkout'
import { COMUNAS_RM } from '../datos/comunasRM'

function mensajeLinea(linea) {
  if (linea?.mensaje) return linea.mensaje
  if (linea?.tipo === 'producto_inactivo') return 'El producto no está activo.'
  if (linea?.tipo === 'sin_stock') return `Solo hay ${linea.stock_disponible ?? 0} unidades disponibles.`
  if (linea?.tipo === 'cantidad_invalida') return 'La cantidad debe ser un entero positivo.'
  return 'La línea requiere revisión antes de continuar.'
}

function Pago() {
  const navigate = useNavigate()
  const usuario = JSON.parse(localStorage.getItem('usuario') || 'null')
  const token = localStorage.getItem('token')
  const esAdmin = Boolean(usuario?.es_admin)
  // `usuario` se lee de localStorage en cada render (objeto nuevo cada vez): el efecto depende de este
  // booleano para no repetir la validación del carrito en cada render.
  const hayUsuario = Boolean(usuario)
  // sin sesión, solo se puede pagar si el cliente eligió "Continuar como invitado" en el carrito
  const conSesion = Boolean(token && usuario)
  const invitado = !conSesion && esModoInvitado()
  const [validacion, setValidacion] = useState(null)
  const [cargando, setCargando] = useState(true)
  const [errorCarrito, setErrorCarrito] = useState('')
  const [errorGeneral, setErrorGeneral] = useState('')
  const [enviando, setEnviando] = useState(false)
  // Mensaje de error al registrar el pedido; si tiene valor, la orden se muestra como rechazada.
  const [errorEnvio, setErrorEnvio] = useState('')
  const [errores, setErrores] = useState({})
  // identificador de esta compra; se mantiene si el cliente reintenta tras un error
  const [operacionId] = useState(() => crypto.randomUUID())
  const [formulario, setFormulario] = useState({
    nombre: usuario?.nombre || '',
    correo: usuario?.email || '',
    direccion: '',
    comuna: '',
    metodo_pago: 'tarjeta',
  })

  useEffect(() => {
    if (((!token || !hayUsuario) && !invitado) || esAdmin) return undefined
    const controlador = new AbortController()
    validarCarrito([], controlador.signal)
      .then(setValidacion)
      .catch(problema => { if (problema.name !== 'AbortError') setErrorCarrito(problema.message) })
      .finally(() => { if (!controlador.signal.aborted) setCargando(false) })
    return () => controlador.abort()
  }, [token, esAdmin, hayUsuario, invitado])

  // sin sesión y sin haber elegido cómo pagar: vuelve al carrito con el panel de opciones abierto
  if (!conSesion && !invitado) return <Navigate to="/carrito" replace state={{ elegirComoPagar: true }} />
  if (esAdmin) {
    return (
      <section className="compra">
        <h1>Finalizar compra</h1>
        <div className="compra-vacio" role="alert">
          <h2>Acceso no disponible para administradores</h2>
          <p>Las cuentas administradoras no pueden iniciar el checkout. Usa una cuenta de cliente activa.</p>
          <Link to="/catalogo">Volver al catálogo</Link>
        </div>
      </section>
    )
  }

  function cambiar(evento) {
    const { name, value } = evento.target
    setFormulario(actual => ({ ...actual, [name]: value }))
    setErrores(actual => ({ ...actual, [name]: undefined }))
  }

  async function enviar(evento) {
    evento.preventDefault()
    setErrorGeneral('')
    const nuevos = validarDatosEntrega(formulario)
    setErrores(nuevos)
    if (Object.keys(nuevos).length > 0) return
    if (!validacion?.aprobado) {
      setErrorGeneral('El carrito tiene cambios o líneas inválidas. Revisa el resumen antes de pagar.')
      return
    }
    await registrarPedido()
  }

  // Registra el pedido; si falla, muestra los errores por campo y la opción de reintentar.
  async function registrarPedido() {
    setErrorEnvio('')
    setEnviando(true)
    try {
      await crearPedido(formulario, operacionId)
      window.dispatchEvent(new Event(EVENTO_CARRITO))
      window.dispatchEvent(new Event(EVENTO_PRODUCTOS))
      navigate('/confirmacion')
    } catch (problema) {
      const erroresCampos = mapearErroresPedidoBackend(problema.erroresPorCampo)
      if (Object.keys(erroresCampos).length > 0) {
        setErrores(actual => ({ ...actual, ...erroresCampos }))
      }
      setErrorEnvio(problema.message || 'No se pudo registrar el pedido. Intenta de nuevo.')
      // El panel de estado queda arriba: se lleva la vista hasta él para que el cliente vea qué pasó.
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } finally {
      setEnviando(false)
    }
  }
  // Estado que muestra la insignia del título: pendiente al entrar, verificando mientras se envía y rechazada si falló.
  let estadoOrden = 'pendiente'
  if (enviando) estadoOrden = 'verificando'
  else if (errorEnvio) estadoOrden = 'rechazada'

  if (cargando) return <section className="compra"><h1>Finalizar compra</h1><p role="status">Validando carrito…</p></section>

  if (errorCarrito) {
    return (
      <section className="compra">
        <h1>Finalizar compra</h1>
        <div className="compra-vacio" role="alert">
          <h2>No pudimos validar el carrito</h2>
          <p>{errorCarrito}</p>
          <Link to="/carrito">Volver al carrito</Link>
        </div>
      </section>
    )
  }

  const carrito = validacion?.carrito || { items: [], total_unidades: 0, total: 0 }
  const lineasInvalidas = validacion?.lineas_invalidas || []
  const cambiosPrecio = validacion?.cambios_precio || []
  const hayBloqueos = !validacion?.aprobado

  return (
    <section className="compra" aria-labelledby="pago-titulo">
      {/* Título con la insignia del estado de la orden y, si falló el registro, el panel "Rechazada" con Reintentar y Volver al carrito. */}
      <div className="compra-titulo-estado">
        <h1 id="pago-titulo">Finalizar compra</h1>
        <EstadoOrden estado={estadoOrden} variante="insignia" />
      </div>
      {errorEnvio && (
        <EstadoOrden
          estado="rechazada"
          titulo="No pudimos registrar tu orden"
          descripcion={`${errorEnvio} No se realizó ningún cobro.`}
          acciones={['reintentar', 'carrito']}
          alAccionar={registrarPedido}
          ocupado={enviando}
        />
      )}
      <p className="compra-aviso">
        El detalle, precios y total provienen de la validación del backend. Solo puedes continuar si el carrito es válido.
      </p>

      {cambiosPrecio.length > 0 && (
        <div className="compra-tarjeta compra-alerta" role="alert">
          <h2>Cambios de precio detectados</h2>
          <ul className="compra-lista-alerta">
            {cambiosPrecio.map(cambio => (
              <li key={`${cambio.item_id}-${cambio.producto_id}`}>
                <strong>{cambio.nombre}</strong>: {pesos.format(cambio.precio_enviado)} → {pesos.format(cambio.precio_actual)}
              </li>
            ))}
          </ul>
        </div>
      )}

      {lineasInvalidas.length > 0 && (
        <div className="compra-tarjeta compra-alerta" role="alert">
          <h2>Líneas que requieren revisión</h2>
          <ul className="compra-lista-alerta">
            {lineasInvalidas.map(linea => (
              <li key={`${linea.item_id}-${linea.producto_id}-${linea.tipo}`}>
                <strong>{linea.nombre}</strong>: {mensajeLinea(linea)}
              </li>
            ))}
          </ul>
          <Link to="/carrito" className="compra-secundario">Revisar carrito</Link>
        </div>
      )}

      <div className="compra-tarjeta">
        <h2>Resumen del pedido</h2>
        <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
          {carrito.items.map(item => (
            <li className="compra-resumen" key={item.id ?? item.producto_id}>
              <span>{item.cantidad} × {item.nombre}</span>
              <span>{pesos.format(item.subtotal)}</span>
            </li>
          ))}
        </ul>
        <div className="compra-total"><span>Total ({carrito.total_unidades} unidades)</span><strong>{pesos.format(carrito.total)}</strong></div>
      </div>

      <form className="compra-formulario" onSubmit={enviar} noValidate>
        <h2>Datos de entrega</h2>
        {invitado && (
          // aviso de compra sin cuenta: el correo es a donde llega la información de la compra
          <p className="compra-aviso-invitado" role="note">
            Estás comprando <strong>como invitado</strong>. Te enviaremos la información de tu compra al correo que indiques.{' '}
            <Link to="/login" state={{ desde: '/pago' }}>Prefiero iniciar sesión</Link>
          </p>
        )}
        <label>Nombre completo
          <input name="nombre" type="text" autoComplete="name" value={formulario.nombre} onChange={cambiar} className={errores.nombre ? 'input-error' : ''} />
          {errores.nombre && <span className="compra-error" role="alert">{errores.nombre}</span>}
        </label>
        <label>Correo electrónico
          <input name="correo" type="email" autoComplete="email" value={formulario.correo} onChange={cambiar} className={errores.correo ? 'input-error' : ''} />
          {errores.correo && <span className="compra-error" role="alert">{errores.correo}</span>}
        </label>
        <div className="campo-doble">
          <label>Dirección
            <input name="direccion" type="text" autoComplete="street-address" value={formulario.direccion} onChange={cambiar} className={errores.direccion ? 'input-error' : ''} />
            {errores.direccion && <span className="compra-error" role="alert">{errores.direccion}</span>}
          </label>
          <label>Comuna
            <select name="comuna" autoComplete="address-level2" value={formulario.comuna} onChange={cambiar} className={errores.comuna ? 'input-error' : ''}>
              <option value="">Selecciona una comuna</option>
              {COMUNAS_RM.map(comuna => (
                <option key={comuna} value={comuna}>{comuna}</option>
              ))}
            </select>
            {errores.comuna && <span className="compra-error" role="alert">{errores.comuna}</span>}
          </label>
        </div>
        <label>Medio de pago deseado
          <select name="metodo_pago" value={formulario.metodo_pago} onChange={cambiar}>
            <option value="tarjeta">Tarjeta (sin datos de tarjeta)</option>
            <option value="transferencia">Transferencia</option>
          </select>
        </label>

        {hayBloqueos && <p className="compra-error" role="alert">No puedes continuar al pago mientras existan cambios de precio o líneas inválidas.</p>}
        {errorGeneral && <p className="compra-error" role="alert">{errorGeneral}</p>}

        <div className="compra-acciones">
          <button type="submit" disabled={enviando || hayBloqueos}>
            {enviando ? 'Registrando pedido…' : 'Confirmar pedido'}
          </button>
          <Link to="/carrito" className="compra-secundario">Volver al carrito</Link>
        </div>
      </form>
    </section>
  )
}

export default Pago
