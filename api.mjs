// Diseño del ejercicio por Andres Simahan. La modificación y redistribución
// requieren autorización. Los cambios autorizados conservan el crédito original
// e identifican a su responsable. Se respetan los avisos de terceros.

// El origen reservado solo permite construir objetos Request. No se abre un puerto.
export const base = 'https://example.invalid'
export const saldoInicial = 2_000_000 // centavos
const error = status => Response.json({ error: status }, { status })

export function crearBilletera() {
  let saldo = saldoInicial
  const operaciones = new Map()

  return async function responder(peticion) {
    const url = new URL(peticion.url)
    if (url.origin !== base || url.search || url.hash) return error(404)
    if (peticion.method === 'GET' && url.pathname === '/extracto') {
      return Response.json({ saldo, movimientos: [...operaciones.values()] })
    }
    if (url.pathname !== '/transferencias') return error(404)
    if (peticion.method !== 'POST') return error(405)

    const clave = peticion.headers.get('Idempotency-Key')
    if (!/^T-[0-9]{3}$/.test(clave)) return error(400)
    if (peticion.headers.get('Content-Type') !== 'application/json') return error(415)

    let orden
    try {
      orden = await peticion.json()
    } catch {
      return error(400)
    }
    if (!orden || typeof orden !== 'object' || Array.isArray(orden)
      || Object.keys(orden).length !== 2 || !['luna', 'sol'].includes(orden.destino)
      || !Number.isSafeInteger(orden.centavos) || orden.centavos <= 0) return error(422)

    // La consulta de la clave va primero. Incluso si el saldo quedó en cero,
    // repetir exactamente la misma orden debe devolver el comprobante original.
    // Esta sección es síncrona y solo tiene sentido dentro de una instancia.
    const { destino, centavos } = orden
    const previa = operaciones.get(clave)
    if (previa) {
      if (previa.destino !== destino || previa.centavos !== centavos) return error(409)
      return Response.json(previa)
    }
    if (centavos > saldo) return error(422)

    saldo -= centavos
    const recibo = { referencia: operaciones.size + 1, destino, centavos, saldo }
    operaciones.set(clave, recibo)
    return Response.json(recibo)
  }
}
