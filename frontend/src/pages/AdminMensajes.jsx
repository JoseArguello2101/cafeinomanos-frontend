import { useCallback, useEffect, useRef, useState } from 'react'
import AdminNav from '../components/AdminNav'
import { listarMensajesContacto, marcarMensajeLeido } from '../services/contacto'
import './Admin.css'
import './AdminMensajes.css'

// Datos de ejemplo para /demo/admin/mensajes (sin backend).
const DEMO = [
    {
        id: 'demo-1',
        correo: 'camila.rojas@cafe.test',
        nombre: 'Camila Andrea Rojas Fuentes',
        asunto: 'Contacto Web',
        mensaje: 'Hola, quisiera consultar si hacen despacho a domicilio en la comuna de Providencia y cuál es el pedido mínimo. Gracias.',
        leido: false,
        respondido: false,
        creado_en: '2026-11-27T10:15:00',
    },
    {
        id: 'demo-2',
        correo: 'diego.mancilla@cafe.test',
        nombre: 'Diego Ignacio Mancilla Parada',
        asunto: 'Contacto Web',
        mensaje: 'Buenas tardes. El café en grano que compré la semana pasada llegó con la fecha de tostado muy antigua. ¿Podrían revisarlo?',
        leido: true,
        respondido: false,
        creado_en: '2026-11-26T17:42:00',
    },
    {
        id: 'demo-3',
        correo: 'adrian.chaug@cafe.test',
        nombre: 'Adrián Felipe Chaug Soto',
        asunto: 'Contacto Web',
        mensaje: 'Felicidades por el servicio, el pedido llegó antes de lo estimado y todo en perfecto estado.',
        leido: true,
        respondido: true,
        creado_en: '2026-11-25T09:03:00',
    },
]

const formatoFecha = new Intl.DateTimeFormat('es-CL', {
    day: '2-digit',
    month: '2-digit',
    year: '2-digit',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
})

function formatearFecha(valor) {
    if (!valor) return ''
    const fecha = new Date(valor)
    return Number.isNaN(fecha.getTime()) ? '' : formatoFecha.format(fecha)
}

function normalizarTexto(valor) {
    return String(valor || '').toLocaleLowerCase('es').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
}

export default function AdminMensajes({ demo = false, tema }) {
    const [mensajes, setMensajes] = useState(demo ? DEMO : [])
    const [cargando, setCargando] = useState(!demo)
    const [error, setError] = useState('')
    const [filtro, setFiltro] = useState('todos')
    const [busqueda, setBusqueda] = useState('')
    const [abierto, setAbierto] = useState(null)
    const [procesando, setProcesando] = useState(null)
    const [aviso, setAviso] = useState(null)
    const contadorAviso = useRef(0)
    const dialogo = useRef(null)

    // Consulta al backend; el estado solo se actualiza cuando llega la respuesta.
    const pedir = useCallback(signal => {
        listarMensajesContacto(signal)
            .then(lista => { setMensajes(lista); setError('') })
            .catch(problema => { if (problema.name !== 'AbortError') setError(problema.message) })
            .finally(() => { if (!signal?.aborted) setCargando(false) })
    }, [])

    // Botón "Actualizar": vuelve a consultar (en demo restablece los ejemplos).
    function cargar() {
        if (demo) { setMensajes(DEMO); return }
        setCargando(true)
        setError('')
        pedir()
    }

    // Aviso flotante: se renueva en cada confirmación y se retira solo a los 3 segundos.
    function notificar(texto) {
        contadorAviso.current += 1
        setAviso({ id: contadorAviso.current, texto })
    }

    useEffect(() => {
        if (!aviso) return undefined
        const temporizador = setTimeout(() => setAviso(null), 3000)
        return () => clearTimeout(temporizador)
    }, [aviso])

    // Marca un mensaje como leído; en demo el cambio se aplica solo a la lista local.
    async function marcarLeido(mensaje) {
        if (procesando) return
        setProcesando(mensaje.id)
        try {
            if (!demo) await marcarMensajeLeido(mensaje.id)
            setMensajes(actuales => actuales.map(item => item.id === mensaje.id ? { ...item, leido: true } : item))
            setAbierto(actual => actual?.id === mensaje.id ? { ...actual, leido: true } : actual)
            notificar(`Mensaje de ${mensaje.correo} marcado como leído.`)
        } catch (problema) {
            notificar(`No se pudo marcar el mensaje como leído: ${problema.message}`)
        } finally {
            setProcesando(null)
        }
    }

    // Al entrar a la sección se consultan los mensajes recibidos.
    useEffect(() => {
        if (demo) return undefined
        const controlador = new AbortController()
        pedir(controlador.signal)
        return () => controlador.abort()
    }, [demo, pedir])

    // Abre o cierra el diálogo con el mensaje completo.
    useEffect(() => {
        if (abierto && !dialogo.current?.open) dialogo.current?.showModal()
        if (!abierto && dialogo.current?.open) dialogo.current.close()
    }, [abierto])

    const sinLeer = mensajes.filter(mensaje => !mensaje.leido).length
    const termino = normalizarTexto(busqueda.trim())
    const visibles = mensajes.filter(mensaje => {
        const porEstado = filtro === 'todos' || (filtro === 'sin_leer' ? !mensaje.leido : mensaje.leido)
        const porTexto = !termino || normalizarTexto(`${mensaje.nombre} ${mensaje.correo}`).includes(termino)
        return porEstado && porTexto
    })

    const pestañas = [
        { clave: 'todos', texto: 'Todos' },
        { clave: 'sin_leer', texto: `Sin leer (${sinLeer})` },
        { clave: 'leidos', texto: 'Leídos' },
    ]

    return (
        <section className="store admin-panel buzon" data-theme={tema} aria-labelledby="buzon-titulo">
            <AdminNav />
            <header className="admin-cabecera buzon-cabecera">
                <p className="admin-etiqueta">Paraíso del Café / Administración</p>
                <h1 id="buzon-titulo">Buzón</h1>
                <p>Consultas y mensajes enviados desde el formulario de contacto.</p>
            </header>

            <div className="buzon-contenido">
                <div className="buzon-toolbar">
                    <div className="buzon-tabs" role="tablist" aria-label="Filtrar mensajes">
                        {pestañas.map(pestaña => (
                            <button
                                key={pestaña.clave}
                                type="button"
                                role="tab"
                                aria-selected={filtro === pestaña.clave}
                                className={`buzon-tab${filtro === pestaña.clave ? ' buzon-tab-activa' : ''}`}
                                onClick={() => setFiltro(pestaña.clave)}
                            >
                                {pestaña.texto}
                            </button>
                        ))}
                    </div>

                    <div className="buzon-herramientas">
                        <label className="visually-hidden" htmlFor="buzon-buscar">Buscar por nombre o correo</label>
                        <input
                            id="buzon-buscar"
                            className="buzon-buscar"
                            type="search"
                            placeholder="Buscar por nombre o correo..."
                            value={busqueda}
                            onChange={evento => setBusqueda(evento.target.value)}
                        />
                        <button type="button" className="btn buzon-actualizar" onClick={cargar} disabled={cargando} aria-label="Actualizar mensajes">
                            <svg className="buzon-icono" viewBox="0 0 24 24" width="15" height="15" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                <path d="M21 12a9 9 0 1 1-2.64-6.36" />
                                <path d="M21 3v6h-6" />
                            </svg>
                            <span>Actualizar</span>
                        </button>
                    </div>
                </div>

                <div className="buzon-estado" role="status" aria-live="polite">
                    {error && <p className="buzon-error" role="alert">{error} <button type="button" className="btn" onClick={cargar}>Reintentar</button></p>}
                    {cargando && <p className="buzon-cargando">Consultando mensajes…</p>}
                    {!cargando && !error && visibles.length === 0 && <p className="buzon-vacio">No hay mensajes en esta vista.</p>}
                </div>

                {visibles.length > 0 && (
                    <ul className="buzon-lista">
                        {visibles.map(mensaje => (
                            <li key={mensaje.id || `${mensaje.correo}-${mensaje.creado_en}`} className={`buzon-fila ${mensaje.leido ? 'buzon-fila-leida' : 'buzon-fila-nueva'}`}>
                                <div className="buzon-remitente">
                                    {!mensaje.leido && <span className="buzon-punto" aria-hidden="true" />}
                                    <div className="buzon-detalle">
                                        <p className="buzon-identidad">
                                            <strong className="buzon-nombre">{mensaje.nombre || 'Nombre no disponible'}</strong>
                                            <span className="buzon-correo">{mensaje.correo}</span>
                                        </p>
                                        <p className="buzon-vista-previa">{mensaje.mensaje}</p>
                                    </div>
                                </div>
                                <div className="buzon-derecha">
                                    <span className="buzon-fecha">{formatearFecha(mensaje.creado_en)}</span>
                                    <div className="buzon-acciones">
                                        <button type="button" className="btn buzon-ver" onClick={() => setAbierto(mensaje)} aria-label={`Ver mensaje de ${mensaje.correo}`}>
                                            Ver mensaje
                                        </button>
                                        {mensaje.leido
                                            ? <span className="buzon-leido">✓ Leído</span>
                                            : (
                                                <button type="button" className="btn buzon-marcar" onClick={() => marcarLeido(mensaje)} disabled={procesando !== null} aria-busy={procesando === mensaje.id} aria-label={`Marcar mensaje de ${mensaje.correo} como leído`}>
                                                    {procesando === mensaje.id ? 'Marcando…' : 'Marcar como leído'}
                                                </button>
                                            )}
                                    </div>
                                </div>
                            </li>
                        ))}
                    </ul>
                )}
            </div>

            <dialog ref={dialogo} className="admin-dialogo buzon-dialogo" aria-labelledby="mensaje-dialogo-titulo" aria-describedby="mensaje-dialogo-texto" onClose={() => setAbierto(null)}>
                <h2 id="mensaje-dialogo-titulo">Mensaje de contacto</h2>
                <p className="buzon-dialogo-meta">
                    <strong>{abierto?.correo}</strong>
                    <span className="admin-propia">{abierto?.nombre} · {abierto?.asunto}</span>
                </p>
                <p id="mensaje-dialogo-texto" className="buzon-dialogo-cuerpo">{abierto?.mensaje}</p>
                <div className="admin-dialogo-acciones">
                    <button type="button" className="btn" onClick={() => setAbierto(null)}>Cerrar</button>
                    {abierto && !abierto.leido && (
                        <button type="button" className="btn buzon-marcar" onClick={() => marcarLeido(abierto)} disabled={procesando !== null} aria-busy={procesando === abierto.id}>
                            {procesando === abierto.id ? 'Marcando…' : 'Marcar como leído'}
                        </button>
                    )}
                </div>
            </dialog>

            {aviso && <div className="buzon-toast" role="status" aria-live="polite">{aviso.texto}</div>}
        </section>
    )
}