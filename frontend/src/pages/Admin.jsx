// #Cris
import { useEffect, useRef, useState } from 'react'
import './Admin.css'
import AdminNav from '../components/AdminNav'
import { listarUsuarios, consultarUsuario, crearUsuario, actualizarUsuario } from '../services/usuarios'

function normalizar(usuario, cuenta) {
  return {
    id: usuario.id, nombre: usuario.first_name || '', apellido: usuario.last_name || '', email: usuario.email,
    admin: usuario.es_admin, activo: usuario.is_active, pendiente: Boolean(usuario.pendiente_activacion),
    propia: String(usuario.email).toLowerCase() === String(cuenta.email).toLowerCase(), fecha: usuario.fecha_registro
  }
}

function Admin({ tema = 'claro' }) {
  const [cuenta] = useState(() => JSON.parse(localStorage.getItem('usuario') || '{}'))
  const [usuarios, setUsuarios] = useState([])
  const [seleccion, setSeleccion] = useState(null)
  const [datos, setDatos] = useState({ nombre: '', apellido: '', email: '', rol: 'CLIENTE' })
  const [errores, setErrores] = useState({})
  const [mensaje, setMensaje] = useState('')
  const [errorServidor, setErrorServidor] = useState('')
  const [cargando, setCargando] = useState(true)
  const [guardando, setGuardando] = useState(false)
  const [revision, setRevision] = useState(0)
  const [modalAbierto, setModalAbierto] = useState(false)
  const pendiente = useRef(false)
  const dialogo = useRef(null)
  const origen = useRef(null)
  const editando = seleccion?.accion === 'editar'
  const creando = seleccion?.accion === 'crear'
  const consultando = seleccion?.accion === 'consultar'
  const formulario = editando || creando
  const bloquear = seleccion?.usuario?.activo
  const accion = bloquear ? 'Bloquear' : 'Reactivar'

  useEffect(() => {
    const controller = new AbortController()
    listarUsuarios(controller.signal).then(lista => {
      setUsuarios(lista.map(usuario => normalizar(usuario, cuenta)))
      setErrorServidor('')
    }).catch(error => {
      if (error.name !== 'AbortError') setErrorServidor(error.message)
    }).finally(() => {
      if (!controller.signal.aborted) setCargando(false)
    })
    return () => controller.abort()
  }, [cuenta, revision])

  async function abrir(usuario, tipo, evento) {
    if (pendiente.current || (usuario?.propia && tipo !== 'consultar')) return
    origen.current = evento.currentTarget
    setSeleccion({ usuario, accion: tipo })
    setDatos({ nombre: usuario?.nombre || '', apellido: usuario?.apellido || '', email: usuario?.email || '', rol: usuario?.admin ? 'ADMIN' : 'CLIENTE' })
    setErrores({})
    setMensaje('')
    setErrorServidor('')
    setModalAbierto(true)
    dialogo.current.showModal()
    if (tipo === 'consultar') {
      pendiente.current = true
      setGuardando(true)
      try {
        const resultado = await consultarUsuario(usuario.id)
        setSeleccion({ usuario: normalizar(resultado, cuenta), accion: tipo })
      } catch (error) { setErrorServidor(error.message) }
      finally { pendiente.current = false; setGuardando(false) }
    }
  }

  async function guardar(evento) {
    if (!seleccion || consultando || pendiente.current || seleccion.usuario?.propia) return
    if (!formulario && seleccion.usuario?.pendiente) return
    evento.preventDefault()
    if (!seleccion || consultando || pendiente.current || seleccion.usuario?.propia) return
    const usuario = seleccion.usuario
    const limpios = { nombre: datos.nombre.trim(), apellido: datos.apellido.trim(), email: datos.email.trim().toLowerCase() }
    if (formulario) {
      const nuevos = {}
      if (!limpios.nombre) nuevos.nombre = 'Ingresa un nombre.'
      if (!limpios.apellido) nuevos.apellido = 'Ingresa un apellido.'
      if (!limpios.email) nuevos.email = 'Ingresa un correo.'
      else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(limpios.email)) nuevos.email = 'Ingresa un correo válido.'
      if (limpios.nombre.length > 150) nuevos.nombre = 'El nombre no puede superar 150 caracteres.'
      if (limpios.apellido.length > 150) nuevos.apellido = 'El apellido no puede superar 150 caracteres.'
      if (limpios.email.length > 150) nuevos.email = 'El correo no puede superar 150 caracteres.'
      if (creando && !['CLIENTE', 'ADMIN'].includes(datos.rol)) nuevos.rol = 'Selecciona un rol válido.'
      setErrores(nuevos)
      if (Object.keys(nuevos).length) {
        dialogo.current.querySelector(`[name="${Object.keys(nuevos)[0]}"]`)?.focus()
        return
      }
    }
    pendiente.current = true
    setGuardando(true)
    setErrorServidor('')
    try {
      const payload = formulario
        ? {
          first_name: limpios.nombre,
          last_name: limpios.apellido,
          email: limpios.email,
          ...(creando ? { rol: datos.rol, es_admin: datos.rol === 'ADMIN' } : {}),
        }
        : { is_active: !usuario.activo }
      const resultado = creando ? await crearUsuario(payload) : await actualizarUsuario(usuario.id, payload)
      const actualizado = normalizar(resultado, cuenta)
      setUsuarios(actuales => creando ? [...actuales, actualizado] : actuales.map(item => item.id === usuario.id ? actualizado : item))
      setMensaje(
        creando
          ? `${actualizado.nombre} ${actualizado.apellido}: cuenta creada pendiente de activación (enlace válido por 24 h).`
          : `${actualizado.nombre} ${actualizado.apellido}: ${editando ? 'datos actualizados' : actualizado.activo ? 'cuenta reactivada' : 'cuenta bloqueada'}.`
      )
      setDatos({ nombre: '', apellido: '', email: '', rol: 'CLIENTE' })
      dialogo.current.close()
    } catch (error) { setErrorServidor(error.message) }
    finally { pendiente.current = false; setGuardando(false) }
  }

  return (
    <section className="store admin-panel" data-theme={tema} aria-labelledby="admin-titulo">
      <AdminNav />
      <header className="admin-cabecera">
        <p className="admin-etiqueta">Paraíso del Café / Administración</p>
        <h1 id="admin-titulo">Gestión de usuarios</h1>
        <p>Administra los datos y el acceso de quienes forman parte de nuestro café.</p>
      </header>
      <div role="status" aria-live="polite">{mensaje && <p className="alert alert-success">{mensaje}</p>}</div>
      {errorServidor && !modalAbierto && <p className="alert alert-danger" role="alert">{errorServidor}</p>}
      <div className="admin-lista">
        <div className="admin-lista-titulo"><h2>Usuarios</h2><span>{usuarios.length} cuentas · {usuarios.filter(usuario => usuario.activo).length} activas</span><div className="admin-acciones"><button className="btn" disabled={cargando || guardando} onClick={() => { setCargando(true); setRevision(actual => actual + 1) }}>Actualizar lista</button><button className="btn admin-guardar" disabled={cargando || guardando || !!errorServidor} onClick={evento => abrir(null, 'crear', evento)}>Crear usuario</button></div></div>
        {cargando && <p role="status">Cargando usuarios…</p>}
        {!cargando && !usuarios.length && !errorServidor && <p>No hay usuarios registrados.</p>}
        <div className="table-responsive" role="region" aria-label="Tabla de usuarios, desplazable horizontalmente" tabIndex={0}>
          <table className="table align-middle mb-0">
            <caption className="visually-hidden">Clientes y administradores. Tu cuenta no se puede modificar desde este panel.</caption>
            <thead><tr>{['Nombre', 'Apellido', 'Correo', 'Rol', 'Estado', 'Acciones'].map(titulo => <th scope="col" key={titulo}>{titulo}</th>)}</tr></thead>
            <tbody>{usuarios.map(usuario => <tr key={usuario.id}>
              <th scope="row">{usuario.nombre}{usuario.propia && <small className="admin-propia">Tu cuenta</small>}</th>
              <td>{usuario.apellido}</td><td>{usuario.email}</td><td>{usuario.admin ? 'Administrador' : 'Cliente'}</td>
              <td><span className={`admin-estado ${usuario.activo ? 'activo' : 'suspendido'}`}>{usuario.activo ? 'Activa' : 'Suspendida'}</span></td>
              <td><div className="admin-acciones">
                <button className="btn btn-sm" disabled={cargando || guardando} aria-label={`Consultar a ${usuario.nombre} ${usuario.apellido}`} onClick={evento => abrir(usuario, 'consultar', evento)}>Consultar</button>
                <button className="btn btn-sm admin-editar" disabled={usuario.propia || cargando || guardando} aria-label={`Editar a ${usuario.nombre} ${usuario.apellido}`} onClick={evento => abrir(usuario, 'editar', evento)}>Editar</button>
                <button className={`btn btn-sm ${usuario.activo ? 'btn-outline-danger' : 'btn-outline-success'}`} disabled={usuario.propia || cargando || guardando} aria-label={`${usuario.activo ? 'Bloquear' : 'Reactivar'} a ${usuario.nombre} ${usuario.apellido}`} onClick={evento => abrir(usuario, 'estado', evento)}>{usuario.activo ? 'Bloquear' : 'Reactivar'}</button>
              </div></td>
            </tr>)}</tbody>
          </table>
        </div>
      </div>
      <dialog ref={dialogo} className="admin-dialogo" aria-labelledby="dialogo-titulo" aria-describedby={formulario || consultando ? undefined : 'dialogo-descripcion'} onCancel={evento => { if (pendiente.current) evento.preventDefault() }} onClose={() => { setModalAbierto(false); setDatos(actual => ({ ...actual, rol: 'CLIENTE' })); origen.current?.focus() }}>
        <form onSubmit={guardar} noValidate>
          <p className="admin-etiqueta">{formulario || consultando ? 'Datos de la cuenta' : 'Confirmar cambio de acceso'}</p>
          <h2 id="dialogo-titulo">{creando ? 'Crear usuario' : consultando ? 'Consultar usuario' : editando ? 'Editar usuario' : `${accion} cuenta`}</h2>
          {errorServidor && <p className="alert alert-danger" role="alert">{errorServidor}</p>}
          {formulario ? <div className="admin-campos">
            {[['nombre', 'Nombre'], ['apellido', 'Apellido'], ['email', 'Correo']].map(([campo, etiqueta]) => <div key={campo}>
              <label className="form-label" htmlFor={`admin-${campo}`}>{etiqueta}</label>
              <input id={`admin-${campo}`} name={campo} type={campo === 'email' ? 'email' : 'text'} disabled={guardando} className={`form-control ${errores[campo] ? 'is-invalid' : ''}`} value={datos[campo]} required aria-invalid={!!errores[campo]} aria-describedby={errores[campo] ? `error-${campo}` : undefined} onChange={evento => setDatos({ ...datos, [campo]: evento.target.value })} />
              {errores[campo] && <div id={`error-${campo}`} className="invalid-feedback">{errores[campo]}</div>}
            </div>)}
            {creando && <div>
              <label className="form-label" htmlFor="admin-rol">Rol</label>
              <select id="admin-rol" name="rol" disabled={guardando} className={`form-select ${errores.rol ? 'is-invalid' : ''}`} value={datos.rol} onChange={evento => setDatos({ ...datos, rol: evento.target.value })}>
                <option value="CLIENTE">Cliente</option>
                <option value="ADMIN">Administrador</option>
              </select>
              {errores.rol && <div className="invalid-feedback">{errores.rol}</div>}
            </div>}
            {creando && <p className="admin-nota">La cuenta quedará pendiente de activación; el usuario definirá su contraseña mediante el enlace seguro de un solo uso (vigente 24 horas).</p>}
          </div> : consultando ? (guardando ? <p role="status">Consultando usuario…</p> : <dl className="admin-detalle"><dt>Nombre</dt><dd>{seleccion?.usuario.nombre} {seleccion?.usuario.apellido}</dd><dt>Correo</dt><dd>{seleccion?.usuario.email}</dd><dt>Rol</dt><dd>{seleccion?.usuario.admin ? 'Administrador' : 'Cliente'}</dd><dt>Estado</dt><dd>{seleccion?.usuario.pendiente ? 'Pendiente de activación' : seleccion?.usuario.activo ? 'Activa' : 'Suspendida'}</dd>{seleccion?.usuario.fecha && <><dt>Fecha de registro</dt><dd>{seleccion.usuario.fecha}</dd></>}</dl>) : <p id="dialogo-descripcion">¿Quieres {bloquear ? 'bloquear' : 'reactivar'} la cuenta de <strong>{seleccion?.usuario.nombre} {seleccion?.usuario.apellido}</strong>? {bloquear ? 'Su estado pasará a suspendida.' : 'Su estado volverá a activa.'} Se actualizará su acceso al sistema.</p>}
          <div className="admin-dialogo-acciones">
            <button type="button" disabled={guardando} className="btn btn-outline-secondary" onClick={() => dialogo.current.close()}>{consultando ? 'Cerrar' : 'Cancelar'}</button>
            {!consultando && <button type="submit" disabled={guardando} className={`btn ${formulario ? 'admin-guardar' : bloquear ? 'btn-danger' : 'btn-success'}`}>{guardando ? 'Guardando…' : creando ? 'Crear usuario' : editando ? 'Guardar cambios' : `${accion} cuenta`}</button>}
          </div>
        </form>
      </dialog>
    </section>
  )
}

export default Admin
