import { afterEach, expect, it, vi } from 'vitest'
import { Hodle } from '../Hodle'
import { HodleError } from '../HodleError'
import type { HodleFetch } from '../types'

const SANDBOX_API_URL = 'https://sandbox-api.hodle.com.br'
const PRODUCTION_API_URL = 'https://api.hodle.com.br'
const API_KEY = 'hodle_test_super_secret_key'

const createSuccessFetch = (): ReturnType<typeof vi.fn<HodleFetch>> => {
  return vi.fn<HodleFetch>().mockImplementation(async () => {
    return new Response(JSON.stringify({ success: true }), {
      status: 200,
      headers: { 'content-type': 'application/json' },
    })
  })
}

const readRequest = (
  call: [input: string | URL, init?: RequestInit],
): { url: string; method: string; body: unknown; headers: Headers } => {
  const [input, init] = call
  const rawBody = typeof init?.body === 'string' ? init.body : undefined

  return {
    url: String(input),
    method: init?.method ?? 'GET',
    body: rawBody ? JSON.parse(rawBody) : undefined,
    headers: new Headers(init?.headers),
  }
}

afterEach(() => {
  vi.restoreAllMocks()
})

it('routes every API resource method with the documented method and path', async () => {
  const fetchMock = createSuccessFetch()
  const client = new Hodle({ apiKey: API_KEY, fetch: fetchMock })

  await client.subaccounts.create({ name: 'Maria' })
  await client.subaccounts.list()
  await client.subaccounts.retrieve('customer/one')
  await client.quotes.create({
    inputCurrency: 'BRL',
    inputPaymentMethod: 'PIX',
    outputCurrency: 'USDT',
    outputPaymentMethod: 'POLYGON',
    inputAmount: '100.00',
  })
  await client.kyc.retrieve({ subAccountId: 'sub-1' })
  await client.kyc.create({ level: 'FULL' })
  await client.kyc.importToken({ importToken: 'single-use-token' })
  await client.accounts.statement({ type: ['deposit', 'payout'], limit: 25 })
  await client.wallets.retrieve({ subAccountId: 'sub-1' })
  await client.wallets.keys()
  await client.wallets.transfer({
    network: 'polygon',
    recipientAddress: '0x123',
    amount: '10.00',
    walletPin: '123456',
    protectedSymmetricKey: 'protected',
  })
  await client.payouts.create({ value: 5_000, network: 'polygon' })
  await client.payouts.retrieve('transaction/one')
  await client.deposits.create({
    value: 5_000,
    asset: 'USDT',
    network: 'polygon',
    address: '0x123',
  })
  await client.lightningInvoices.create({ value: 1_000 })

  const requests = fetchMock.mock.calls.map(readRequest)
  const routes = requests.map(({ method, url }) => [method, url])

  expect(routes).toEqual([
    ['POST', `${SANDBOX_API_URL}/api/subaccount`],
    ['GET', `${SANDBOX_API_URL}/api/subaccount`],
    ['GET', `${SANDBOX_API_URL}/api/subaccount/customer%2Fone`],
    ['POST', `${SANDBOX_API_URL}/api/quote`],
    ['GET', `${SANDBOX_API_URL}/api/kyc?subAccountId=sub-1`],
    ['POST', `${SANDBOX_API_URL}/api/kyc`],
    ['POST', `${SANDBOX_API_URL}/api/kyc/import-token`],
    [
      'GET',
      `${SANDBOX_API_URL}/api/account/statement?type=deposit&type=payout&limit=25`,
    ],
    ['GET', `${SANDBOX_API_URL}/api/wallet?subAccountId=sub-1`],
    ['POST', `${SANDBOX_API_URL}/api/wallet/keys`],
    ['POST', `${SANDBOX_API_URL}/api/wallet/transfer`],
    ['POST', `${SANDBOX_API_URL}/api/wallet/payout`],
    ['GET', `${SANDBOX_API_URL}/api/wallet/payout/transaction%2Fone`],
    ['POST', `${SANDBOX_API_URL}/api/deposit/asset`],
    ['POST', `${SANDBOX_API_URL}/api/lightning/invoice`],
  ])
  expect(requests[0]?.body).toEqual({ name: 'Maria' })
  expect(requests[0]?.headers.get('authorization')).toBe(`Bearer ${API_KEY}`)
  expect(requests[0]?.headers.get('user-agent')).toBe('@hodle/sdk/0.1.0')
})

it('infers production from a live key and allows an explicit custom URL', async () => {
  const productionFetch = createSuccessFetch()
  const customFetch = createSuccessFetch()
  const production = new Hodle({
    apiKey: 'hodle_live_example',
    fetch: productionFetch,
  })
  const custom = new Hodle({
    apiKey: API_KEY,
    baseUrl: 'http://127.0.0.1:8787/',
    fetch: customFetch,
  })

  await production.wallets.retrieve()
  await custom.wallets.retrieve()

  expect(String(productionFetch.mock.calls[0]?.[0])).toBe(
    `${PRODUCTION_API_URL}/api/wallet`,
  )
  expect(String(customFetch.mock.calls[0]?.[0])).toBe(
    'http://127.0.0.1:8787/api/wallet',
  )
})

it('lets an explicit environment override key-prefix inference', async () => {
  const fetchMock = createSuccessFetch()
  const client = new Hodle({
    apiKey: 'hodle_live_example',
    environment: 'sandbox',
    fetch: fetchMock,
  })

  await client.wallets.retrieve()

  expect(String(fetchMock.mock.calls[0]?.[0])).toBe(
    `${SANDBOX_API_URL}/api/wallet`,
  )
})

it('does not allow custom headers to replace bearer authentication', async () => {
  const fetchMock = createSuccessFetch()
  const client = new Hodle({ apiKey: API_KEY, fetch: fetchMock })

  await client.wallets.retrieve(
    {},
    {
      headers: {
        Authorization: 'Bearer attacker',
        'X-Correlation-ID': 'req-1',
      },
    },
  )

  const request = readRequest(fetchMock.mock.calls[0]!)

  expect(request.headers.get('authorization')).toBe(`Bearer ${API_KEY}`)
  expect(request.headers.get('x-correlation-id')).toBe('req-1')
})

it('throws a typed error with API diagnostics and retry metadata', async () => {
  const fetchMock = vi.fn<HodleFetch>().mockResolvedValue(
    new Response(
      JSON.stringify({
        success: false,
        error: `Per transaction limit exceeded ${API_KEY}`,
        errorCode: 'PER_TX_LIMIT_EXCEEDED',
        details: [
          { field: 'value', message: `above the account limit ${API_KEY}` },
        ],
      }),
      {
        status: 403,
        headers: { 'retry-after': '30', 'x-request-id': 'request-123' },
      },
    ),
  )
  const client = new Hodle({ apiKey: API_KEY, fetch: fetchMock })

  const error = await client.payouts
    .create({ value: 500_000, network: 'polygon' })
    .catch((reason: unknown) => reason)

  expect(error).toBeInstanceOf(HodleError)
  expect(error).toMatchObject({
    message: 'Per transaction limit exceeded [REDACTED]',
    status: 403,
    code: 'PER_TX_LIMIT_EXCEEDED',
    details: [
      { field: 'value', message: 'above the account limit [REDACTED]' },
    ],
    requestId: 'request-123',
    retryAfter: 30,
    outcomeUnknown: false,
  })
})

it('treats a 2xx success false response as an API error', async () => {
  const fetchMock = vi
    .fn<HodleFetch>()
    .mockResolvedValue(
      new Response(
        JSON.stringify({ success: false, error: `Rejected ${API_KEY}` }),
        { status: 200 },
      ),
    )
  const client = new Hodle({ apiKey: API_KEY, fetch: fetchMock })

  await expect(client.wallets.retrieve()).rejects.toMatchObject({
    name: 'HodleError',
    message: 'Rejected [REDACTED]',
    status: 200,
  })
})

it('marks a transport failure on a mutation as unknown and never retries it', async () => {
  const fetchMock = vi
    .fn<HodleFetch>()
    .mockRejectedValue(new Error(`network failure for ${API_KEY}`))
  const client = new Hodle({ apiKey: API_KEY, fetch: fetchMock })

  const error = await client.payouts
    .create({ value: 5_000, network: 'polygon' })
    .catch((reason: unknown) => reason)

  expect(fetchMock).toHaveBeenCalledTimes(1)
  expect(error).toBeInstanceOf(HodleError)

  if (!(error instanceof HodleError)) {
    throw new Error('Expected HodleError')
  }

  expect(error).toMatchObject({ outcomeUnknown: true })
  expect(error.message).toContain('Do not retry')
  expect(error.message).not.toContain(API_KEY)
  expect(String(error.cause)).not.toContain(API_KEY)
})

it('reports a timeout without marking a read as outcome unknown', async () => {
  const fetchMock = vi.fn<HodleFetch>((_input, init) => {
    return new Promise((_resolve, reject) => {
      init?.signal?.addEventListener('abort', () => {
        reject(new DOMException('aborted', 'AbortError'))
      })
    })
  })
  const client = new Hodle({ apiKey: API_KEY, fetch: fetchMock, timeoutMs: 1 })

  const error = await client.wallets
    .retrieve()
    .catch((reason: unknown) => reason)

  expect(error).toBeInstanceOf(HodleError)

  if (!(error instanceof HodleError)) {
    throw new Error('Expected HodleError')
  }

  expect(error.message).toContain('timed out after 1ms')
  expect(error.outcomeUnknown).toBe(false)
})

it('honors a signal that was already aborted before the request', async () => {
  const fetchMock = vi.fn<HodleFetch>((_input, init) => {
    expect(init?.signal?.aborted).toBe(true)

    return Promise.reject(new DOMException('aborted', 'AbortError'))
  })
  const controller = new AbortController()
  const client = new Hodle({ apiKey: API_KEY, fetch: fetchMock })

  controller.abort()

  const error = await client.wallets
    .retrieve({}, { signal: controller.signal })
    .catch((reason: unknown) => reason)

  expect(error).toBeInstanceOf(HodleError)

  if (!(error instanceof HodleError)) {
    throw new Error('Expected HodleError')
  }

  expect(error.message).toContain('was aborted by the caller')
  expect(error.outcomeUnknown).toBe(false)
})

it('requires a non-empty API key before making requests', () => {
  expect(() => new Hodle({ apiKey: '   ' })).toThrowError(
    'options.apiKey is required.',
  )
})
