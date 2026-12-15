// Diseño del ejercicio por Andres Simahan. La modificación y redistribución
// requieren autorización. Los cambios autorizados conservan el crédito original
// e identifican a su responsable. Se respetan los avisos de terceros.

import { ensayar, verificar } from './escenario.mjs'

const pesos = centavos => (centavos / 100).toFixed(2).replace('.', ',')
const lineas = [
  '# Resultado de la prueba de reintentos',
  '',
  'Ana inicia una transferencia de 5000,00 con un saldo de 20000,00.',
  'El cliente pierde la primera respuesta. El banco de pruebas sí observa el estado HTTP.',
  '',
  '| Acción del cliente | HTTP | Débitos | Saldo final | Evaluación |',
  '| --- | --- | ---: | ---: | --- |'
]
for (const [accion, clave, debePasar] of [
  ['Conserva la clave', 'T-001', true],
  ['Genera una clave nueva', 'T-002', false]
]) {
  const caso = await ensayar(clave)
  const fallos = verificar(caso)
  const resultado = fallos.length ? 'Revisar ' + fallos.join(', ') : 'Un solo débito'
  const fila = [accion, caso.estados.join(' / '), caso.despues.movimientos.length,
    pesos(caso.despues.saldo), resultado]
  lineas.push('| ' + fila.join(' | ') + ' |')
  if ((fallos.length === 0) !== debePasar) process.exitCode = 1
}
lineas.push('', 'La segunda fila es un control negativo intencional. El servidor interpreta la clave nueva como una segunda orden.',
  'El cliente debe conservar la clave de la operación original hasta resolver su estado.',
  '', '[Volver al ejercicio](README.md) · [English](README.en.md)')
console.log(lineas.join('\n'))
