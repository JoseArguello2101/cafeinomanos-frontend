import { useEffect, useRef, useState } from 'react'
import AdminNav from '../components/AdminNav'
import { listarMensajesContacto, obtenerMensajeContacto } from '../services/contacto'
import './Admin.css'

const DEMO_MENSAJES = [
    {
        id: 1,
        nombre: 'Camila Rojas',
        correo: 'camila@cafe.test',
        contenido: 'Hola, ¿tienen café en grano de tueste medio disponible para despacho esta semana?',
        creado_en: '2026-11-26T15:30:00',
    },
    {
        id: 2,
        nombre: 'Diego Muñoz',
        correo: 'diego@cafe.test',
        contenido: 'Quisiera consultar por precios mayoristas para eventos corporativos en Santiago.',
        creado_en: '2026-11-25T11:15:00',
    },
]

const formatoFecha = new Intl.DateTimeFormat('es-CL', { dateStyle: 'medium', timeStyle: 'short' })

function formatearFecha(valor) {
    if (!valor) return 'Fecha no disponible'
    const fecha = new Date(valor)
    return Number.isNaN(fecha.getTime()) ? String(valor) : formatoFecha.format(fecha)
}

export default function AdminMensajes({ demo = false, tema = 'claro' }) {
    const [cuenta] = useState(() => JSON.parse(localStorage.getItem('usuario') || '{}'))
    const demostracion = demo || cuenta.demo === true
    const [mensajes, setMensajes] = useState(() => (demostracion ? DEMO_MENSAJES : []))
    const [cargando, setCargando] = useState(!demostracion)
    const [errorServidor, setErrorServidor] = useState('')
    const [revision, setRevision] = useState(0)

    const [seleccionado, setSeleccionado] = useState(null)
    const [cargandoDetalle, setCargandoDetalle] = useState(false)
    const [errorDetalle, setErrorDetalle] = useState('')
    const dialogo = useRef(null)
    const origenFoco = useRef(null)

    useEffect(() => {
        if (demostracion) return undefined
        const controlador = new AbortController()
        listarMensajesContacto(controlador.signal)
            .then(lista => {
                setMensajes(lista)
                setErrorServidor('')
            })
            .catch(error => {
                if (error.name !== 'AbortError') setErrorServidor(error.message)
            })
            .finally(() => {
                if (!controlador.signal.aborted) setCargando(false)
            })
        return () => controlador.abort()
    }, [demostracion, revision])

    async function verDetalle(mensaje, evento) {
        origenFoco.current = evento?.currentTarget || null
        setErrorDetalle('')
        setSeleccionado(mensaje)
        dialogo.current?.showModal()
        if (demostracion || !mensaje?.id) return

        setCargandoDetalle(true)
        try {
            const detalle = await obtenerMensajeContacto(mensaje.id)
            setSeleccionado(detalle)
        } catch (error) {
            setErrorDetalle(error.message || 'No se pudo cargar el detalle del mensaje.')
        } finally {
            setCargandoDetalle(false)
        }
    }

    return (
        <section className="store admin-panel" data-theme={tema} aria-labelledby="mensajes-titulo">
            <AdminNav />
            <header className="admin-cabecera">
                <p className="admin-etiqueta">Paraíso del Café / Administración</p>
                <h1 id="mensajes-titulo">Mensajes de contacto</h1>
                <p>Consulta las dudas y mensajes enviados por visitantes y clientes desde el formulario público.</p>
            </header>

            <div className="admin-demo">
                {demostracion
                    ? <><strong>Modo demostración.</strong> Mensajes de ejemplo: inicia sesión como administrador conectado para leer los mensajes reales.</>
                    : <><strong>Mensajes conectados.</strong> Se muestran los registros almacenados desde el formulario de contacto.</>}
            </div>

            {errorServidor && <p className="alert alert-danger" role="alert">{errorServidor}</p>}

            <div className="admin-lista">
                <div className="admin-lista-titulo">
                    <h2>Bandeja de entrada</h2>
                    <span>{mensajes.length} mensajes</span>
                    {!demostracion && (
                        <div className="admin-acciones">
                            <button
                                type="button"
                                className="btn"
                                disabled={cargando}
                                onClick={() => { setCargando(true); setRevision(actual => actual + 1) }}
                            >
                                Actualizar lista
                            </button>
                        </div>
                    )}
                </div>

                {cargando && <p role="status">Cargando mensajes…</p>}
                {!cargando && !mensajes.length && !errorServidor && <p>No hay mensajes de contacto registrados.</p>}

                {mensajes.length > 0 && (
                    <div className="table-responsive" role="region" aria-label="Tabla de mensajes de contacto" tabIndex={0}>
                        <table className="table align-middle mb-0">
                            <thead>
                                <tr>
                                    <th scope="col">Nombre</th>
                                    <th scope="col">Correo</th>
                                    <th scope="col">Fecha de recepción</th>
                                    <th scope="col">Resumen</th>
                                    <th scope="col">Acciones</th>
                                </tr>
                            </thead>
                            <tbody>
                                {mensajes.map(item => {
                                    const texto = item.contenido || item.mensaje || ''
                                    const resumen = texto.length > 70 ? `${texto.slice(0, 70)}…` : texto
                                    return (
                                        <tr key={item.id}>
                                            <th scope="row">{item.nombre}</th>
                                            <td>{item.correo}</td>
                                            <td>{formatearFecha(item.creado_en)}</td>
                                            <td>{resumen}</td>
                                            <td>
                                                <button
                                                    type="button"
                                                    className="btn btn-sm"
                                                    aria-label={`Ver mensaje de ${item.nombre}`}
                                                    onClick={evento => verDetalle(item, evento)}
                                                >
                                                    Ver mensaje
                                                </button>
                                            </td>
                                        </tr>
                                    )
                                })}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>

            <dialog
                ref={dialogo}
                className="admin-dialogo"
                aria-labelledby="mensaje-dialogo-titulo"
                onClose={() => { setSeleccionado(null); setErrorDetalle(''); origenFoco.current?.focus() }}
            >
                <p className="admin-etiqueta">Detalle de contacto</p>
                <h2 id="mensaje-dialogo-titulo">{seleccionado?.nombre || 'Mensaje'}</h2>

                {errorDetalle && <p className="alert alert-danger" role="alert">{errorDetalle}</p>}
                {cargandoDetalle ? (
                    <p role="status">Consultando detalle completo…</p>
                ) : seleccionado && (
                    <dl className="admin-detalle">
                        <dt>Nombre</dt>
                        <dd>{seleccionado.nombre}</dd>
                        <dt>Correo</dt>
                        <dd><a href={`mailto:${seleccionado.correo}`}>{seleccionado.correo}</a></dd>
                        <dt>Fecha de recepción</dt>
                        <dd>{formatearFecha(seleccionado.creado_en)}</dd>
                        <dt>Contenido completo</dt>
                        <dd style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>
                            {seleccionado.contenido || seleccionado.mensaje}
                        </dd>
                    </dl>
                )}

                <div className="admin-dialogo-acciones">
                    <button type="button" className="btn btn-outline-secondary" onClick={() => dialogo.current?.close()}>
                        Cerrar
                    </button>
                </div>
            </dialog>
        </section>
    )
}