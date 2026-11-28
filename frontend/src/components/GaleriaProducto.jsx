import { useState } from 'react'
import { imagenPorProducto } from '../productos'

// Galería del detalle: la foto del producto arriba y esa misma foto 4 veces abajo.
function GaleriaProducto({ producto }) {
  const [fallida, setFallida] = useState(false)
  const respaldo = imagenPorProducto(producto)
  const imagen = producto.imagen || producto.imagenes?.[0] || respaldo
  // Igual que en el catálogo: si la URL del backend no carga, se usa la foto local del producto.
  const fuente = !imagen || fallida ? respaldo : imagen

  return (
    <div className="galeria" aria-label={`Galería de imágenes de ${producto.nombre}`}>
      <img
        className="galeria-principal"
        src={fuente}
        alt={producto.nombre}
        onError={() => setFallida(true)}
      />
      <ul className="galeria-miniaturas" aria-label={`Cuatro vistas de ${producto.nombre}`}>
        {Array.from({ length: 4 }, (_, indice) => (
          <li key={indice}>
            <img src={fuente} alt="" onError={() => setFallida(true)} />
          </li>
        ))}
      </ul>
    </div>
  )
}

export default GaleriaProducto
