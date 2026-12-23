![Un solo débito. Dos intentos de pago, una sola transferencia.](.github/portada/es.png)

[English](README.en.md) · [Otra demo, separada: CyberWallet Lab](https://cyberwallet-lab.onrender.com/) · [Ver el resultado](resultado.md)

# ¿Le cobraron dos veces a Ana?

Ejercicio en memoria, sin servidor real: muestra por qué reintentar una transferencia puede cobrarla dos veces y cómo probarlo.

Ana tiene 20.000 pesos y envía 5.000. El servidor registra la transferencia, pero la respuesta se pierde. Ana vuelve a tocar el botón.

**Para aprobar el caso necesito ver 15.000 de saldo, un solo movimiento y un comprobante que corresponda a ese movimiento.** El código HTTP por sí solo deja pasar el error más caro.

| Qué hace el cliente al reintentar | Respuestas que observa la prueba | Débitos | Saldo final |
| --- | --- | ---: | ---: |
| Conserva la clave original | 200 y 200 | 1 | 15.000 |
| Genera una clave distinta | 200 y 200 | 2 | 10.000 |

La segunda fila es intencional. Para la API, la clave nueva identifica otra orden válida. Para Ana sigue siendo el mismo pago. El defecto que busco está en cómo el cliente decide reintentar.

## Reproducir con Node.js 24

Desde la raíz del proyecto, con Node instalado, ejecutá los dos comandos por separado.

```sh
node --test
node informe.mjs
```

El primero ejecuta los casos y comprueba que la [tabla guardada](resultado.md) siga vigente. El segundo imprime los resultados en Markdown. No hace falta instalar paquetes ni iniciar servicios.

## Por dónde empezar a leer

1. [El escenario](escenario.mjs) descarta la primera respuesta. Un observador conoce ambos estados HTTP. El cliente solo recibe el comprobante del segundo intento.
2. [Las pruebas](reintentos.test.mjs) contrastan el comprobante con el extracto. También cubren un centavo, saldo agotado, dos solicitudes en vuelo y el reenvío de una orden después de otra operación.
3. [La API en memoria](api.mjs) usa `Request` y `Response`. Si se conserva la clave pero cambian el importe o el destinatario, devuelve `409` y deja el saldo intacto.

## El límite que me interesa discutir

Un comprobante viejo tiene que conservar el saldo que dejó **en su momento**. Reenviarlo mañana no debería cambiar lo que aparece hoy en el extracto. Hay una prueba específica para esa diferencia.

El ejemplo usa una instancia, importes ficticios en centavos y almacenamiento temporal. No abre conexiones. Probar dos solicitudes en el mismo proceso deja pendientes el aislamiento en base de datos, los reinicios y la concurrencia entre réplicas. La [billetera con servidor](https://cyberwallet-lab.onrender.com/) es una demostración separada, con sus propios datos.

---

[Andrés Simahan](https://andres-simahan.web.app/) · QA y automatización de pruebas
