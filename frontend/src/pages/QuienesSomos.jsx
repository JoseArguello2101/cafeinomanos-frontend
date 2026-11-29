import { Link } from 'react-router-dom'
import empleadoDelMes from '../assets/empleado_del_mes.jpg'
import DatosContacto from '../components/DatosContacto'
import { useContenidos } from '../contenidos'
import './PaginasContenido.css'
import './QuienesSomos.css'

function QuienesSomos() {
  const { contenidos } = useContenidos()
  const contenido = contenidos.quienes_somos
  const imagen = contenido.imagen_url || empleadoDelMes

  return (
    <div className="quienes">
      <section className="quienes-historia" aria-labelledby="historia-titulo">
        <h1 id="historia-titulo" className="quienes-titulo quienes-titulo-principal">
          {contenido.titulo}
        </h1>
        {contenido.subtitulo && <p className="pagina-subtitulo">{contenido.subtitulo}</p>}
        <p className="quienes-texto">{contenido.texto}</p>
        {contenido.texto_secundario && (
          <p className="quienes-texto quienes-texto--secundario">{contenido.texto_secundario}</p>
        )}
      </section>

      <hr className="quienes-separador" />

      <section className="quienes-honor" aria-labelledby="honor-titulo">
        <h2 id="honor-titulo" className="quienes-titulo quienes-titulo-seccion">EN HONOR A</h2>

        <figure className="quienes-figura">
          <img
            className="quienes-imagen"
            src={imagen}
            alt={contenido.imagen_alt || 'Empleado del mes'}
          />
        </figure>
      </section>

      <hr className="quienes-separador quienes-separador--corto" />

      <section className="quienes-colaboradores" aria-labelledby="colaboradores-titulo">
        <h2 id="colaboradores-titulo" className="quienes-titulo quienes-titulo-seccion">
          COLABORADORES EJECUTIVOS DE ALTO NIVEL
        </h2>

        <ul className="quienes-colaboradores-grid">
          <li><span className="quienes-colaboradores-etiqueta">Patricio Chaug</span></li>
          <li><span className="quienes-colaboradores-etiqueta">Gabriel Moreno</span></li>
          <li><span className="quienes-colaboradores-etiqueta">Brandon Valdés</span></li>
          <li><span className="quienes-colaboradores-etiqueta">José Argüello</span></li>
          <li><span className="quienes-colaboradores-etiqueta">Javiera Fuentealba</span></li>
          <li><span className="quienes-colaboradores-etiqueta">Cristóbal Garrido</span></li>
        </ul>
      </section>

      <DatosContacto contenido={contenido} />

      <div className="quienes-cierre">
        <Link to="/catalogo" className="btn btn-primary quienes-cta">Explorar catálogo</Link>
      </div>
    </div>
  )
}

export default QuienesSomos