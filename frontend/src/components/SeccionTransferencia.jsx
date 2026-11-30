// #Cris
import { useId, useRef, useState } from 'react'
import { subirComprobanteTransferencia } from '../services/pedido'
import { formatearPrecio } from '../services/productos'
import './SeccionPago.css'

// Datos de la cuenta para transferir. Son de EJEMPLO: la tienda es un proyecto de prueba.
const CUENTA_TRANSFERENCIA = [
  ['Banco', 'BancoEstado'],
  ['Tipo de cuenta', 'Cuenta corriente'],
  ['Número de cuenta', '12345678'],
  ['Titular', 'Paraíso del Café SpA'],
  ['RUT', '12345678-9'],
  ['Correo', 'pagos@paraisodelcafe.cl'],
]

// Archivos que acepta el backend para el comprobante
const TIPOS_ACEPTADOS = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf']
const TAMANO_MAXIMO = 5 * 1024 * 1024 // 5 MB

function formatearTamano(bytes) {
  return bytes >= 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`
}

/**
 * Pago por transferencia bancaria dentro de Confirmación.
 * Muestra los datos de la cuenta (de ejemplo), el monto y el código de la orden a indicar en el
 * comentario, y debajo una casilla para subir la captura o PDF del comprobante. Al subirlo, la
 * orden queda "Verificando pago" hasta que la administración revise la transferencia.
 * No redirige a Webpay.
 */
function SeccionTransferencia({ pedido, alActualizar }) {
  const idCampo = useId()
  const campo = useRef(null)
  const [archivo, setArchivo] = useState(null)
  const [error, setError] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [exito, setExito] = useState('')
  const comprobante = pedido.comprobante

  function elegir(evento) {
    const elegido = evento.target.files?.[0] || null
    setExito('')
    setError('')
    if (!elegido) { setArchivo(null); return }
    if (!TIPOS_ACEPTADOS.includes(elegido.type)) {
      setError('El comprobante debe ser una imagen (JPG, PNG o WEBP) o un PDF.')
      setArchivo(null)
      evento.target.value = ''
      return
    }
    if (elegido.size > TAMANO_MAXIMO) {
      setError('El comprobante no puede pesar más de 5 MB.')
      setArchivo(null)
      evento.target.value = ''
      return
    }
    setArchivo(elegido)
  }

  async function enviar(evento) {
    evento.preventDefault()
    if (!archivo) {
      setError('Elige la captura o PDF del comprobante antes de enviarlo.')
      campo.current?.focus()
      return
    }
    setEnviando(true)
    setError('')
    try {
      const actualizado = await subirComprobanteTransferencia(pedido.id, archivo)
      setExito(`Recibimos tu comprobante "${archivo.name}". Confirmaremos tu pago después de revisar la transferencia.`)
      setArchivo(null)
      if (campo.current) campo.current.value = ''
      alActualizar?.(actualizado)
    } catch (problema) {
      setError(problema.message || 'No se pudo subir el comprobante. Intenta de nuevo.')
    } finally {
      setEnviando(false)
    }
  }

  return (
    <section className="compra-tarjeta seccion-pago seccion-transferencia" aria-labelledby="seccion-transferencia-titulo">
      <h2 id="seccion-transferencia-titulo">Pago por transferencia</h2>
      <p className="seccion-pago-aviso">
        Transfiere el total a la siguiente cuenta y luego sube el comprobante. Son datos de ejemplo
        (entorno de prueba): no transfieras dinero real.
      </p>

      {/* Datos de la cuenta, el monto y el código que se debe indicar en el comentario */}
      <dl className="seccion-transferencia-datos">
        {CUENTA_TRANSFERENCIA.map(([etiqueta, valor]) => (
          <div key={etiqueta}><dt>{etiqueta}</dt><dd>{valor}</dd></div>
        ))}
        <div><dt>Monto a transferir</dt><dd className="seccion-pago-monto">{formatearPrecio(pedido.total, 'CLP')}</dd></div>
        <div><dt>Comentario de la transferencia</dt><dd><strong>{pedido.codigo}</strong></dd></div>
      </dl>

      {comprobante && !exito && (
        <p className="seccion-transferencia-recibido" role="status">
          ✓ Comprobante recibido: <strong>{comprobante.nombre_archivo}</strong> ({formatearTamano(comprobante.tamano)}).
          Estamos revisando tu transferencia. Si te equivocaste de archivo, puedes subir otro.
        </p>
      )}
      {exito && <p className="seccion-transferencia-recibido" role="status">✓ {exito}</p>}

      {/* Casilla para guardar la captura o PDF del comprobante */}
      <form className="seccion-transferencia-formulario" onSubmit={enviar} noValidate>
        <label htmlFor={idCampo}>{comprobante || exito ? 'Reemplazar comprobante' : 'Comprobante de transferencia'}</label>
        <input
          id={idCampo}
          ref={campo}
          type="file"
          accept={TIPOS_ACEPTADOS.join(',')}
          onChange={elegir}
          aria-describedby={`${idCampo}-ayuda`}
          aria-invalid={Boolean(error)}
        />
        <p id={`${idCampo}-ayuda`} className="seccion-transferencia-ayuda">
          Captura de pantalla o PDF (JPG, PNG, WEBP o PDF, máximo 5 MB).
          {archivo && <> Elegido: <strong>{archivo.name}</strong> ({formatearTamano(archivo.size)}).</>}
        </p>
        {error && <p className="compra-error" role="alert">{error}</p>}
        <button type="submit" className="seccion-pago-boton" disabled={enviando}>
          {enviando
            ? <><span className="seccion-pago-spinner" aria-hidden="true" />Subiendo comprobante…</>
            : 'Enviar comprobante'}
        </button>
      </form>
    </section>
  )
}

export default SeccionTransferencia
