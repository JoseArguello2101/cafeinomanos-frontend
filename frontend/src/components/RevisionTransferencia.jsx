import { useState } from 'react'
import { obtenerComprobante, revisarTransferencia } from '../services/incidencias'

// Estado de la revisión del comprobante, con ícono y tono (el color nunca es la única señal).
const REVISIONES = {
  PENDIENTE: { texto: 'Por revisar', icono: '…', tono: 'aviso' },
  APROBADO: { texto: 'Aprobada', icono: '✓', tono: 'ok' },
  RECHAZADO: { texto: 'Rechazada', icono: '✕', tono: 'error' },
}

const fecha = new Intl.DateTimeFormat('es-CL', { dateStyle: 'short', timeStyle: 'short' })

function formatearTamano(bytes) {
  return bytes >= 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`
}

// Revisión simulada en modo demostración (/demo/admin/incidencias), sin backend.
function revisarDemo(incidencia, decision, motivo) {
  const aprobar = decision === 'aprobar'
  return {
    mensaje: aprobar
      ? 'Transferencia aprobada: la orden quedó confirmada.'
      : 'Transferencia rechazada: la orden se canceló y su stock volvió al catálogo.',
    incidencia: {
      ...incidencia,
      estado: aprobar ? 'CONFIRMADO' : 'CANCELADO',
      pago: { estado: aprobar ? 'AUTORIZADO' : 'RECHAZADO', pasarela: 'transferencia', tiene_token: false },
      reserva: { estado: 'liberada' },
      inventario: { estado: aprobar ? 'consolidado' : 'devuelto', movimientos: [] },
      transferencia: {
        ...incidencia.transferencia,
        comprobante: { ...incidencia.transferencia.comprobante, estado_revision: aprobar ? 'APROBADO' : 'RECHAZADO', motivo_rechazo: motivo },
      },
    },
  }
}

/**
 * Pago por transferencia de una orden en el panel de incidencias.
 * Muestra el comprobante que subió el cliente, permite abrirlo y decidir:
 * - Aprobar pago: la orden queda confirmada y se envían los correos de compra.
 * - Rechazar: pide un motivo (lo ve el cliente), cancela la orden y devuelve su stock.
 * Las dos acciones piden confirmación antes de enviarse.
 */
function RevisionTransferencia({ incidencia, demo, ocupado, alRevisar }) {
  // null | 'aprobar' | 'rechazar': acción que se está confirmando
  const [accion, setAccion] = useState(null)
  const [motivo, setMotivo] = useState('')
  const [error, setError] = useState('')
  const [enviando, setEnviando] = useState(false)
  const idMotivo = `motivo-transferencia-${incidencia.id}`

  if (!incidencia.transferencia) return null
  const comprobante = incidencia.transferencia.comprobante
  if (!comprobante) {
    return (
      <div className="incidencia-transferencia">
        <h4>Pago por transferencia</h4>
        <p className="incidencia-transferencia-nota">El cliente todavía no sube el comprobante.</p>
      </div>
    )
  }
  const revision = REVISIONES[comprobante.estado_revision] || REVISIONES.PENDIENTE
  const pendiente = comprobante.estado_revision === 'PENDIENTE' && incidencia.estado === 'REVISION_REQUERIDA'

  async function verComprobante() {
    setError('')
    if (demo) {
      setError('En modo demostración no hay archivo para mostrar.')
      return
    }
    // la pestaña se abre en el mismo clic (si no, el navegador la bloquea) y luego se carga el archivo
    const ventana = window.open('', '_blank')
    try {
      const url = await obtenerComprobante(incidencia.id)
      if (ventana) ventana.location.href = url
      else window.location.assign(url)
    } catch (problema) {
      ventana?.close()
      setError(problema.message)
    }
  }

  function elegir(nueva) {
    setAccion(nueva)
    setError('')
  }

  async function confirmar() {
    if (accion === 'rechazar' && motivo.trim().length < 5) {
      setError('Escribe el motivo del rechazo (al menos 5 caracteres): el cliente lo verá en su orden.')
      document.getElementById(idMotivo)?.focus()
      return
    }
    setEnviando(true)
    setError('')
    try {
      const respuesta = demo
        ? revisarDemo(incidencia, accion, motivo.trim())
        : await revisarTransferencia(incidencia.id, accion, motivo.trim())
      alRevisar(respuesta)
      setAccion(null)
      setMotivo('')
    } catch (problema) {
      setError(problema.message || 'No se pudo guardar la revisión.')
    } finally {
      setEnviando(false)
    }
  }

  return (
    <div className="incidencia-transferencia">
      <h4>Pago por transferencia</h4>
      <dl className="incidencia-datos">
        <div className="incidencia-dato">
          <dt>Comprobante</dt>
          <dd>{comprobante.nombre_archivo} ({formatearTamano(comprobante.tamano)})</dd>
        </div>
        <div className="incidencia-dato">
          <dt>Subido</dt>
          <dd>{comprobante.subido_en ? fecha.format(new Date(comprobante.subido_en)) : '—'}</dd>
        </div>
        <div className="incidencia-dato">
          <dt>Revisión</dt>
          <dd>
            <span className={`incidencia-insignia tono-${revision.tono}`}>
              <span aria-hidden="true">{revision.icono}</span> {revision.texto}
            </span>
          </dd>
        </div>
      </dl>
      {comprobante.estado_revision === 'RECHAZADO' && comprobante.motivo_rechazo && (
        <p className="incidencia-transferencia-nota">Motivo del rechazo: {comprobante.motivo_rechazo}</p>
      )}

      {/* Motivo obligatorio al rechazar: es lo que verá el cliente en su orden */}
      {accion === 'rechazar' && (
        <div className="incidencia-motivo">
          <label htmlFor={idMotivo}>Motivo del rechazo (lo verá el cliente)</label>
          <textarea
            id={idMotivo}
            rows={2}
            maxLength={300}
            value={motivo}
            onChange={evento => { setMotivo(evento.target.value); setError('') }}
            placeholder="Ej.: el monto transferido no coincide con el total del pedido."
          />
        </div>
      )}
      {accion && (
        <p className="incidencia-aviso tono-aviso" role="status">
          {accion === 'aprobar'
            ? <>¿Confirmas que la transferencia llegó? La orden quedará <strong>confirmada</strong> y se enviarán los correos.</>
            : <>La orden se <strong>cancelará</strong> y su stock volverá al catálogo. Esta acción no se puede deshacer.</>}
        </p>
      )}
      {error && <p className="incidencia-aviso tono-error" role="alert">{error}</p>}

      <div className="incidencia-acciones incidencia-acciones--transferencia">
        <button type="button" className="btn" onClick={verComprobante}>Ver comprobante</button>
        {pendiente && !accion && (
          <>
            <button type="button" className="btn" onClick={() => elegir('rechazar')} disabled={ocupado}>Rechazar</button>
            <button type="button" className="btn admin-guardar" onClick={() => elegir('aprobar')} disabled={ocupado}>Aprobar pago</button>
          </>
        )}
        {pendiente && accion && (
          <>
            <button type="button" className="btn" onClick={() => elegir(null)} disabled={enviando}>Cancelar</button>
            <button type="button" className="btn admin-guardar" onClick={confirmar} disabled={enviando} aria-busy={enviando}>
              {enviando ? 'Guardando…' : accion === 'aprobar' ? 'Sí, aprobar pago' : 'Sí, rechazar'}
            </button>
          </>
        )}
      </div>
    </div>
  )
}

export default RevisionTransferencia
