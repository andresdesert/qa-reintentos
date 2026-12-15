// Diseño del ejercicio por Andres Simahan. La modificación y redistribución
// requieren autorización. Los cambios autorizados conservan el crédito original
// e identifican a su responsable. Se respetan los avisos de terceros.

import test from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { base, crearBilletera, saldoInicial } from './api.mjs'
import { ensayar, extracto, importe, orden, verificar } from './escenario.mjs'

test('tras perder la respuesta, una sola orden deja un único débito', async () => {
  const caso = await ensayar('T-001')
  assert.deepEqual(caso.estados, [200, 200])
  assert.equal(caso.despues.saldo, 1_500_000)
  assert.deepEqual(caso.despues.movimientos, [caso.comprobante])
  assert.deepEqual(verificar(caso), [])
})

test('control negativo · dos HTTP 200 pueden esconder un doble débito', async () => {
  const caso = await ensayar('T-002')
  assert.deepEqual(caso.estados, [200, 200])
  assert.equal(caso.despues.movimientos.length, 2)
  assert.equal(caso.despues.saldo, 1_000_000)
  assert.deepEqual(verificar(caso), ['saldo', 'cantidad', 'movimiento', 'comprobante'])
})

test('dos solicitudes en vuelo comparten un comprobante en esta instancia', async () => {
  const api = crearBilletera()
  const par = await Promise.all([api(orden('T-001')), api(orden('T-001'))])
  assert.deepEqual(par.map(x => x.status), [200, 200])
  const [a, b] = await Promise.all(par.map(x => x.json()))
  assert.deepEqual(a, b)
  assert.deepEqual(await extracto(api), { saldo: saldoInicial - importe, movimientos: [a] })
})

test('misma clave con importe o destinatario distinto devuelve conflicto y conserva el estado', async () => {
  const api = crearBilletera()
  assert.equal((await api(orden('T-001'))).status, 200)
  const antes = await extracto(api)
  for (const otra of [orden('T-001', importe + 1), orden('T-001', importe, 'sol')]) {
    assert.equal((await api(otra)).status, 409)
    assert.deepEqual(await extracto(api), antes)
  }
})

test('saldo en cero admite un reintento válido y rechaza un centavo adicional', async () => {
  const api = crearBilletera()
  const pagarTodo = () => api(orden('T-001', saldoInicial))
  const recibo = await (await pagarTodo()).json()
  assert.deepEqual(await (await pagarTodo()).json(), recibo)
  assert.equal((await api(orden('T-002', 1))).status, 422)
  assert.deepEqual(await extracto(api), { saldo: 0, movimientos: [recibo] })
})

test('reintentar una orden antigua no restaura el saldo de ese momento', async () => {
  const api = crearBilletera()
  const primerRecibo = await (await api(orden('T-001', 1))).json()
  await api(orden('T-002', 2))
  const estado = await extracto(api)
  assert.deepEqual(await (await api(orden('T-001', 1))).json(), primerRecibo)
  assert.equal(estado.saldo, saldoInicial - 3)
  assert.deepEqual(await extracto(api), estado)
})

test('los rechazos no consumen saldo ni reservan la clave de una orden posterior', async () => {
  const api = crearBilletera()
  for (const importeInvalido of [0, -1, 0.5, '100', saldoInicial + 1, null, Number.NaN]) {
    assert.equal((await api(orden('T-001', importeInvalido))).status, 422)
  }
  assert.equal((await api(orden('T-001', 10, 'otro'))).status, 422)
  assert.equal((await api(orden(''))).status, 400)
  assert.deepEqual(await extracto(api), { saldo: saldoInicial, movimientos: [] })
  assert.equal((await api(orden('T-001', 1))).status, 200)
  assert.equal((await extracto(api)).saldo, saldoInicial - 1)
})

test('solo se aceptan cuerpos del contrato, con ruta, tipo y método válidos', async () => {
  const api = crearBilletera()
  const ruta = base + '/transferencias'
  const post = (body, tipo = 'application/json') => new Request(ruta, {
    method: 'POST', headers: { 'Content-Type': tipo, 'Idempotency-Key': 'T-001' }, body
  })
  for (const [peticion, esperado] of [
    [new Request(ruta), 405], [new Request(base + '/otra'), 404],
    [post('[]'), 422], [post('null'), 422], [post('{'), 400], [post('{}', 'text/plain'), 415],
    [post('{"centavos":1,"destino":"sol","extra":true}'), 422]
  ]) assert.equal((await api(peticion)).status, esperado)
  assert.deepEqual(await extracto(api), { saldo: saldoInicial, movimientos: [] })
})

test('la verificación detecta inconsistencias aunque el resto del caso coincida', async () => {
  const caso = await ensayar('T-001')
  for (const [campo, alterar] of [
    ['respuesta', c => { c.estados[1] = 500 }],
    ['saldo', c => { c.despues.saldo -= 1 }],
    ['cantidad', c => { c.despues.movimientos.length = 0 }],
    ['movimiento', c => { c.despues.movimientos[0].destino = 'sol' }],
    ['comprobante', c => { c.comprobante.referencia += 1 }]
  ]) {
    const copia = structuredClone(caso)
    alterar(copia)
    assert.ok(verificar(copia).includes(campo), campo)
  }
})

test('la tabla versionada coincide con una ejecución nueva', () => {
  const cmd = fileURLToPath(new URL('./informe.mjs', import.meta.url))
  const actual = execFileSync(process.execPath, [cmd], { encoding: 'utf8', windowsHide: true })
  const publicado = readFileSync(new URL('./resultado.md', import.meta.url), 'utf8')
  assert.equal(publicado.replaceAll('\r\n', '\n').trimEnd(), actual.trimEnd())
})
