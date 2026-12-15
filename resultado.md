# Resultado de la prueba de reintentos

Ana inicia una transferencia de 5000,00 con un saldo de 20000,00.
El cliente pierde la primera respuesta. El banco de pruebas sí observa el estado HTTP.

| Acción del cliente | HTTP | Débitos | Saldo final | Evaluación |
| --- | --- | ---: | ---: | --- |
| Conserva la clave | 200 / 200 | 1 | 15000,00 | Un solo débito |
| Genera una clave nueva | 200 / 200 | 2 | 10000,00 | Revisar saldo, cantidad, movimiento, comprobante |

La segunda fila es un control negativo intencional. El servidor interpreta la clave nueva como una segunda orden.
El cliente debe conservar la clave de la operación original hasta resolver su estado.

[Volver al ejercicio](README.md) · [English](README.en.md)
