![One debit. Two payment attempts, one transfer.](.github/portada/en.png)

[Español](README.md) · [Try the browser scenario](https://andres-simahan.web.app/atalaya-en.html#wallet-case) · [Generated report in Spanish](resultado.md)

# Was Ana charged twice?

Ana starts with 20,000 pesos and sends 5,000. The server records the transfer. The response never reaches her phone, so she taps the button again.

**I expect a balance of 15,000, one debit and a receipt that matches the ledger.** A status-only check misses the most expensive failure here.

| What the client does on retry | HTTP responses observed by the test | Debits | Final balance |
| --- | --- | ---: | ---: |
| Reuses the original key | 200 and 200 | 1 | 15,000 |
| Generates a fresh key | 200 and 200 | 2 | 10,000 |

The second row is deliberate. The API sees a new key and accepts a second order. Ana still thinks she made one payment. This is a test of the client's retry policy.

## Run with Node.js 24

From the repository root, run each command separately. No package installation or server is required.

```sh
node --test
node informe.mjs
```

The first command runs the tests and checks the [saved report](resultado.md) against a fresh run. The second prints the report in Markdown. The source, test names and report are in Spanish.

## Read the test first

1. [The scenario](escenario.mjs) discards the first response. An observer records both status codes. The client sees only the second receipt.
2. [The tests](reintentos.test.mjs) compare the receipt with the ledger. They also cover a one-cent transfer, an empty account, overlapping requests and replaying an earlier payment after a later one.
3. [The in-memory API](api.mjs) uses `Request` and `Response`. Reusing a key with a different amount or recipient returns `409` and leaves the balance untouched.

## One detail worth discussing

An old receipt should show the balance **at the time of the transfer**. Replaying it tomorrow must leave today's balance intact. There is a dedicated test for that distinction.

This exercise uses a single process, synthetic amounts in cents and temporary state. It opens no network connections. Overlapping requests within one process do not establish transaction isolation or behavior across restarts or replicas. The [interactive story](https://andres-simahan.web.app/atalaya-en.html#wallet-case) and the [Java-backed wallet](https://cyberwallet-lab.onrender.com/) are separate demonstrations with their own data.

---

[Andrés Simahan](https://andres-simahan.web.app/en.html) · Quality engineering and test automation
