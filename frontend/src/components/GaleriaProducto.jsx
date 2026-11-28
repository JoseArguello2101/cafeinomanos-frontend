import { useState } from 'react'
import { imagenPorProducto } from '../productos'

/** Galería interactiva del detalle: muestra las 4 a 6 imágenes registradas del producto. */
function GaleriaProducto({ producto }) {
  const respaldo = imagenPorProducto(producto)
  const lista = Array.isArray(producto?.imagenes) && producto.imagenes.length
    ? producto.imagenes
    : [producto?.imagen || respaldo]

  const [indiceActivo, setIndiceActivo] = useState(0)
  const [fallidas, setFallidas] = useState({})

  const activoSeguro = Math.min(indiceActivo, lista.length - 1)
  const urlActiva = fallidas[activoSeguro] ? respaldo : lista[activoSeguro]

  function altDe(indice) {
    const personalizado = String(producto?.imagenes_alt?.[indice] || '').trim()
    return personalizado || `${producto?.nombre || 'Producto'} — imagen ${indice + 1}`
  }

  function marcarFallida(indice) {
    setFallidas(actual => (actual[indice] ? actual : { ...actual, [indice]: true }))
  }

  return (
    <div className="galeria" aria-label={`Galería de imágenes de ${producto?.nombre || 'producto'}`}>
      <img
        className="galeria-principal"
        src={urlActiva}
        alt={altDe(activoSeguro)}
        onError={() => marcarFallida(activoSeguro)}
      />
      {fallidas[activoSeguro] && (
        <p className="galeria-aviso" role="status">
          No se pudo cargar la imagen original; se muestra una imagen de respaldo.
        </p>
      )}
      <ul className="galeria-miniaturas" aria-label={`Imágenes registradas de ${producto?.nombre || 'producto'}`}>
        {lista.map((url, indice) => {
          const activa = indice === activoSeguro
          const srcMiniatura = fallidas[indice] ? respaldo : url
          return (
            <li key={`${indice}-${url}`}>
              <button
                type="button"
                className={`galeria-miniatura-btn${activa ? ' activa' : ''}`}
                aria-label={`Ver imagen ${indice + 1} de ${lista.length}: ${altDe(indice)}`}
                aria-pressed={activa}
                onClick={() => setIndiceActivo(indice)}
              >
                <img
                  src={srcMiniatura}
                  alt=""
                  onError={() => marcarFallida(indice)}
                />
              </button>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

export default GaleriaProducto