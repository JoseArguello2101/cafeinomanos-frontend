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
 * Normaliza los campos ya vengan desde PostgreSQL o desde MongoDB.
 */
export async function listarMensajesContacto(signal) {
  const resultado = await solicitar('/contacto/', { signal })
  if (!Array.isArray(resultado?.data)) {
    throw new Error('La respuesta del backend no tiene el formato esperado.')
  }
  return resultado.data.map(mensaje => ({
    id: mensaje._id || mensaje.id,
    correo: mensaje.email || mensaje.correo || '',
    nombre: mensaje.nombre || '',
    asunto: mensaje.asunto || 'Contacto Web',
    mensaje: mensaje.mensaje || mensaje.contenido || '',
    leido: Boolean(mensaje.leido),
    respondido: Boolean(mensaje.respondido),
    creado_en: mensaje.creado_en || null,
  }))
}

/** Obtiene el detalle completo de un mensaje específico por identificador. */
export async function obtenerMensajeContacto(id, signal) {
  const resultado = await solicitar(`/contacto/${encodeURIComponent(id)}/`, { signal })
  if (!resultado?.mensaje) {
    throw new Error('El backend no devolvió el detalle del mensaje.')
  }
  return resultado.mensaje
}

/** Marca como leído un mensaje del buzón (solo administradores). */
export function marcarMensajeLeido(id) {
  return solicitar(`/contacto/${encodeURIComponent(id)}/leido/`, { method: 'PATCH' })
}