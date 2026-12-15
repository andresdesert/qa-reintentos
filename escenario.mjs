// Diseño del ejercicio por Andres Simahan. La modificación y redistribución
// requieren autorización. Los cambios autorizados conservan el crédito original
// e identifican a su responsable. Se respetan los avisos de terceros.

import { base, crearBilletera } from './api.mjs'

export const importe = 500_000
export const orden = (clave, centavos = importe, destino = 'luna') =>
  new Request(base + '/transferencias', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Idempotency-Key': clave },
    body: JSON.stringify({ destino, centavos })
  })

export async function extracto(api) {
  const respuesta = await api(new Request(base + '/extracto'))
  if (respuesta.status !== 200) throw new Error('No se pudo verificar el extracto')
  return respuesta.json()
}

// El banco de pruebas observa el primer envío y descarta su respuesta.
// El cliente solo puede consultar lo que devuelve el reintento.
export async function ensayar(claveReintento) {
  const api = crearBilletera()
  const antes = await extracto(api)
  const primera = await api(orden('T-001'))
  await primera.body.cancel()
  const segunda = await api(orden(claveReintento))
  return {
    estados: [primera.status, segunda.status],
    comprobante: await segunda.json(),
    antes,
    despues: await extracto(api)
  }
}

export function verificar({ estados, comprobante, antes, despues }) {
  const fallos = []
  if (estados.length !== 2 || !estados.every(codigo => codigo === 200)) fallos.push('respuesta')
  if (despues.saldo !== antes.saldo - importe) fallos.push('saldo')
  const nuevos = despues.movimientos.slice(antes.movimientos.length)
  if (nuevos.length !== 1) fallos.push('cantidad')
  const primero = nuevos[0]
  if (!primero || primero.centavos !== importe || primero.destino !== 'luna'
    || primero.saldo !== despues.saldo) fallos.push('movimiento')
  if (!primero || comprobante.referencia !== primero.referencia
    || comprobante.centavos !== importe || comprobante.destino !== 'luna'
    || comprobante.saldo !== despues.saldo) fallos.push('comprobante')
  return fallos
}
