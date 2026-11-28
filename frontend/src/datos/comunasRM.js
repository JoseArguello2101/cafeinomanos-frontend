/**
 * Comunas de la Región Metropolitana de Santiago (52 comunas).
 * Fuente: Anexo:Comunas de Chile de Wikipedia (Código Único Territorial).
 * Se mantiene estático para que el checkout no dependa de un servicio externo.
 */
export const COMUNAS_RM = [
  "Alhué",
  "Buin",
  "Calera de Tango",
  "Cerrillos",
  "Cerro Navia",
  "Colina",
  "Conchalí",
  "Curacaví",
  "El Bosque",
  "El Monte",
  "Estación Central",
  "Huechuraba",
  "Independencia",
  "Isla de Maipo",
  "La Cisterna",
  "La Florida",
  "La Granja",
  "La Pintana",
  "La Reina",
  "Lampa",
  "Las Condes",
  "Lo Barnechea",
  "Lo Espejo",
  "Lo Prado",
  "Macul",
  "Maipú",
  "María Pinto",
  "Melipilla",
  "Ñuñoa",
  "Padre Hurtado",
  "Paine",
  "Pedro Aguirre Cerda",
  "Peñaflor",
  "Peñalolén",
  "Pirque",
  "Providencia",
  "Pudahuel",
  "Puente Alto",
  "Quilicura",
  "Quinta Normal",
  "Recoleta",
  "Renca",
  "San Bernardo",
  "San Joaquín",
  "San José de Maipo",
  "San Miguel",
  "San Pedro",
  "San Ramón",
  "Santiago",
  "Talagante",
  "Til Til",
  "Vitacura"
]

const COMUNAS_SET = new Set(COMUNAS_RM)

/** Verifica que el valor enviado al backend sea una comuna de la RM. */
export function esComunaValida(comuna) {
  return COMUNAS_SET.has(String(comuna || '').trim())
}
