import { Link } from 'react-router-dom'
import empleadoDelMes from '../assets/empleado_del_mes.jpg'
import { useContenidos } from '../contenidos'
import './PaginasContenido.css'
import './QuienesSomos.css'

const TEXTO_QUIENES_SOMOS = 'Somos un e-commerce especializado en la venta de productos de importantísima procedencia cultural, próximo a un impacto social para todo el mundo. Los mejores accesorios, cafés y sobre todo la repostería más exquisita que puede existir. Nos enorgullecemos en las entregas y proceso completamente libre de cualquier amarillismo. No esperamos que seas un cliente normal, esperamos que seas parte de nuestra comunidad de Cafeinomanos y tengan un espléndido paraíso de cafeína.'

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
        <p className="quienes-texto">{TEXTO_QUIENES_SOMOS}</p>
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

      <div className="quienes-cierre">
        <Link to="/catalogo" className="btn btn-primary quienes-cta">Explorar catálogo</Link>
      </div>
    </div>
  )
}

export default QuienesSomos