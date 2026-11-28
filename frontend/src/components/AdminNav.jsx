import { NavLink, useLocation } from 'react-router-dom'

export default function AdminNav() {
  const { pathname } = useLocation()
  const base = pathname.startsWith('/demo/') ? '/demo/admin' : '/admin'
  return <nav className="admin-secciones" aria-label="Secciones de administración">
    <NavLink to={base} end>Usuarios</NavLink>
    <NavLink to={`${base}/productos`}>Productos</NavLink>
    <NavLink to={`${base}/contenidos`}>Contenidos</NavLink>
    {/* Buzón del formulario público de contacto */}
    <NavLink to={`${base}/mensajes`}>Buzón</NavLink>
    {/* Órdenes pendientes o en revisión y su conciliación */}
    <NavLink to={`${base}/incidencias`}>Incidencias de compra</NavLink>
    {/* Correos de compra fallidos o inciertos y su reintento */}
    <NavLink to={`${base}/notificaciones`}>Correos</NavLink>
    {/* Tema global del sitio */}
    <NavLink to={`${base}/apariencia`}>Apariencia</NavLink>
    {base === '/admin' && <NavLink to="/admin/importar">Importar usuarios</NavLink>}
  </nav>
}
