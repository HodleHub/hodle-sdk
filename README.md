# @hodle/sdk

Official Node.js and TypeScript SDK for the [Hodle API](https://docs.hodle.com.br/).

Source: [github.com/HodleHub/hodle-sdk](https://github.com/HodleHub/hodle-sdk)

## Install

```bash
npm install @hodle/sdk
```

Node.js 18.17 or newer is required. The package has no runtime dependencies and
ships ESM, CommonJS, source maps, and TypeScript declarations.

## Quick start

```ts
import { Hodle } from '@hodle/sdk'

const hodle = new Hodle({
  apiKey: process.env.HODLE_API_KEY!,
})

const quote = await hodle.quotes.create({
  inputCurrency: 'BRL',
  inputPaymentMethod: 'PIX',
  outputCurrency: 'USDT',
  outputPaymentMethod: 'POLYGON',
  inputAmount: '100.00',
})

console.log(quote.data?.outputAmount)
```

The API key selects the environment automatically:

- `hodle_test_...` uses `https://sandbox-api.hodle.com.br`.
- `hodle_live_...` uses `https://api.hodle.com.br`.
- Unknown prefixes default to sandbox, so an unrecognized key cannot
  accidentally move production money.

You can select the environment explicitly:

```ts
const hodle = new Hodle({
  apiKey: process.env.HODLE_API_KEY!,
  environment: 'sandbox',
})
```

Use `baseUrl` for a local server or an API-compatible proxy.

## Resources

| SDK method | API operation |
| --- | --- |
| `subaccounts.create(body)` | `POST /api/subaccount` |
| `subaccounts.list()` | `GET /api/subaccount` |
| `subaccounts.retrieve(id)` | `GET /api/subaccount/{id}` |
| `quotes.create(body)` | `POST /api/quote` |
| `kyc.retrieve(query?)` | `GET /api/kyc` |
| `kyc.create(body)` | `POST /api/kyc` |
| `kyc.importToken(body)` | `POST /api/kyc/import-token` |
| `accounts.statement(query?)` | `GET /api/account/statement` |
| `wallets.retrieve(query?)` | `GET /api/wallet` |
| `wallets.keys()` | `POST /api/wallet/keys` |
| `wallets.transfer(body)` | `POST /api/wallet/transfer` |
| `payouts.create(body)` | `POST /api/wallet/payout` |
| `payouts.retrieve(id)` | `GET /api/wallet/payout/{id}` |
| `deposits.create(body)` | `POST /api/deposit/asset` |
| `lightningInvoices.create(body)` | `POST /api/lightning/invoice` |

Every request and response is typed from Hodle's public OpenAPI document.
Response envelopes are returned without reshaping, so the SDK stays aligned
with the REST API.

## Create a PIX payout

Amounts sent as `value` are integer BRL cents. The following request pays
R$ 50.00:

```ts
const payout = await hodle.payouts.create({
  value: 5_000,
  network: 'polygon',
  asset: 'USDT',
  pixKey: 'recipient@example.com',
  pixKeyType: 'EMAIL',
  walletPin: process.env.HODLE_WALLET_PIN!,
  protectedSymmetricKey: process.env.HODLE_PROTECTED_SYMMETRIC_KEY!,
  externalId: 'order-123',
})

const status = await hodle.payouts.retrieve(payout.transactionId!)
```

The SDK never retries requests automatically. A transport failure during a
mutation may mean the server accepted the operation even though the response
did not reach your process. Reconcile using your `externalId`, webhook event,
or returned resource identifier before retrying.

## Error handling

```ts
import { HodleError } from '@hodle/sdk'

try {
  await hodle.payouts.create(request)
} catch (error) {
  if (!(error instanceof HodleError)) throw error

  console.error(error.message)
  console.error(error.status)
  console.error(error.code)
  console.error(error.details)
  console.error(error.requestId)
  console.error(error.retryAfter)

  if (error.outcomeUnknown) {
    // Reconcile this mutation. Do not retry it blindly.
  }
}
```

The API key is redacted if an underlying transport includes it in an error
message. Custom request headers cannot override the `Authorization` header.

Request methods accept an optional final argument with a caller abort signal,
timeout override, and additional headers:

```ts
await hodle.wallets.retrieve(
  { subAccountId: 'customer-123' },
  { timeoutMs: 10_000, signal: controller.signal },
)
```

Reads default to 15 seconds and mutations default to 60 seconds.

## Verify webhooks

Always pass the exact raw request body before JSON parsing or
re-serialization. The verifier uses constant-time comparison and rejects
timestamps older than five minutes by default.

```ts
import { verifyWebhookSignature } from '@hodle/sdk'

const valid = verifyWebhookSignature({
  rawBody,
  signature: request.headers['x-hodle-signature'] ?? '',
  timestamp: request.headers['x-hodle-timestamp'] ?? '',
  secret: process.env.HODLE_WEBHOOK_SECRET!,
})

if (!valid) {
  throw new Error('Invalid Hodle webhook')
}
```

The same helper is available as `hodle.webhooks.verifySignature(...)`.

## License

MIT
