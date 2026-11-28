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
/** Lista todos los mensajes de contacto recibidos (solo administradores). */
export async function listarMensajesContacto(signal) {
  const resultado = await solicitar('/contacto/', { signal })
  if (!Array.isArray(resultado?.data)) {
    throw new Error('La respuesta del backend no tiene el formato esperado.')
  }
  return resultado.data
}

/** Obtiene el detalle completo de un mensaje específico por identificador. */
export async function obtenerMensajeContacto(id, signal) {
  const resultado = await solicitar(`/contacto/${encodeURIComponent(id)}/`, { signal })
  if (!resultado?.mensaje) {
    throw new Error('El backend no devolvió el detalle del mensaje.')
  }
  return resultado.mensaje
}