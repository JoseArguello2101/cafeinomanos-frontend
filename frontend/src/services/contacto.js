import { solicitar } from '../api'

/**
 * Envía los datos del formulario de contacto al backend de Django.
 * Los errores por campo del backend quedan en error.erroresPorCampo.
 */
export async function enviarMensajeContacto({ nombre, correo, mensaje }) {
  return solicitar('/contacto/', {
    method: 'POST',
    auth: false,
    datos: {
      nombre: nombre.trim(),
      correo: correo.trim(),
      mensaje: mensaje.trim(),
    },
  })
}

/**
 * Lista los mensajes del formulario de contacto (solo administradores).
 * El backend entrega los documentos de MongoDB: el correo viene en `email`
 * y el identificador en `_id`; se normalizan para que el panel use una sola forma.
 */
export async function listarMensajesContacto(signal) {
  const resultado = await solicitar('/contacto/', { signal })
  const mensajes = Array.isArray(resultado?.data) ? resultado.data : []
  return mensajes.map(mensaje => ({
    id: mensaje._id || mensaje.id,
    correo: mensaje.email || mensaje.correo || '',
    nombre: mensaje.nombre || '',
    asunto: mensaje.asunto || 'Contacto Web',
    mensaje: mensaje.mensaje || '',
    leido: Boolean(mensaje.leido),
    respondido: Boolean(mensaje.respondido),
    creado_en: mensaje.creado_en || null,
  }))
}

/** Marca como leído un mensaje del buzón (solo administradores). */
export function marcarMensajeLeido(id) {
  return solicitar(`/contacto/${encodeURIComponent(id)}/leido/`, { method: 'PATCH' })
}
