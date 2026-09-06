import { HodleError } from './HodleError'
import type {
  ApiErrorDetail,
  HodleFetch,
  HodleOptions,
  HodleRequestOptions,
} from './types'

const PRODUCTION_API_URL = 'https://api.hodle.com.br'
const SANDBOX_API_URL = 'https://sandbox-api.hodle.com.br'
const DEFAULT_READ_TIMEOUT_MS = 15_000
const DEFAULT_WRITE_TIMEOUT_MS = 60_000
const SDK_USER_AGENT = '@hodle/sdk/0.1.0'

export type HodleQueryValue =
  string | number | boolean | Array<string> | undefined

export type HodleRequestArgs = {
  method: 'GET' | 'POST'
  path: string
  query?: Record<string, HodleQueryValue>
  body?: unknown
  mutation?: boolean
  options?: HodleRequestOptions
}

export type HodleRequest = <ResponseBody>(
  args: HodleRequestArgs,
) => Promise<ResponseBody>

const isRecord = (value: unknown): value is Record<string, unknown> => {
  return typeof value === 'object' && value !== null
}

const inferEnvironmentUrl = (apiKey: string): string => {
  if (apiKey.startsWith('hodle_live_') || apiKey.startsWith('hk_live_')) {
    return PRODUCTION_API_URL
  }

  return SANDBOX_API_URL
}

const resolveBaseUrl = (options: HodleOptions): string => {
  if (options.baseUrl) {
    return options.baseUrl.replace(/\/+$/, '')
  }

  if (options.environment === 'production') {
    return PRODUCTION_API_URL
  }

  if (options.environment === 'sandbox') {
    return SANDBOX_API_URL
  }

  return inferEnvironmentUrl(options.apiKey)
}

const appendQueryValue = (
  params: URLSearchParams,
  key: string,
  value: HodleQueryValue,
): void => {
  if (value === undefined) {
    return
  }

  if (Array.isArray(value)) {
    value.forEach((item) => params.append(key, item))

    return
  }

  params.append(key, String(value))
}

const buildUrl = (args: {
  baseUrl: string
  path: string
  query?: Record<string, HodleQueryValue>
}): string => {
  const url = new URL(args.path, args.baseUrl)

  if (!args.query) {
    return url.toString()
  }

  Object.entries(args.query).forEach(([key, value]) => {
    appendQueryValue(url.searchParams, key, value)
  })

  return url.toString()
}

const parseResponse = async (response: Response): Promise<unknown> => {
  const body = await response.text()

  if (!body) {
    return undefined
  }

  try {
    return JSON.parse(body)
  } catch {
    return body
  }
}

const extractDetails = (body: unknown): Array<ApiErrorDetail> | undefined => {
  if (!isRecord(body) || !Array.isArray(body.details)) {
    return undefined
  }

  return body.details.filter(isRecord).map((detail) => ({
    field: typeof detail.field === 'string' ? detail.field : undefined,
    message: typeof detail.message === 'string' ? detail.message : undefined,
  }))
}

const extractString = (body: unknown, key: string): string | undefined => {
  if (!isRecord(body) || typeof body[key] !== 'string') {
    return undefined
  }

  return body[key]
}

const isFailureBody = (body: unknown): boolean => {
  return isRecord(body) && body.success === false
}

const parseRetryAfter = (response: Response): number | undefined => {
  const header = response.headers.get('retry-after')

  if (!header) {
    return undefined
  }

  const seconds = Number(header)

  if (Number.isFinite(seconds)) {
    return seconds
  }

  const retryAt = Date.parse(header)

  if (!Number.isFinite(retryAt)) {
    return undefined
  }

  return Math.max(0, Math.ceil((retryAt - Date.now()) / 1_000))
}

const redactApiKey = (message: string, apiKey: string): string => {
  return message.split(apiKey).join('[REDACTED]')
}

const redactDetails = (args: {
  details?: Array<ApiErrorDetail>
  apiKey: string
}): Array<ApiErrorDetail> | undefined => {
  return args.details?.map((detail) => ({
    field: detail.field ? redactApiKey(detail.field, args.apiKey) : undefined,
    message: detail.message
      ? redactApiKey(detail.message, args.apiKey)
      : undefined,
  }))
}

const createApiError = (args: {
  response: Response
  body: unknown
  apiKey: string
}): HodleError => {
  const rawMessage =
    extractString(args.body, 'error') ??
    `Hodle API responded with status ${args.response.status}`

  return new HodleError({
    message: redactApiKey(rawMessage, args.apiKey),
    status: args.response.status,
    code: extractString(args.body, 'errorCode'),
    details: redactDetails({
      details: extractDetails(args.body),
      apiKey: args.apiKey,
    }),
    requestId: args.response.headers.get('x-request-id') ?? undefined,
    retryAfter: parseRetryAfter(args.response),
  })
}

const getTimeoutMs = (args: {
  request: HodleRequestArgs
  options: HodleOptions
}): number => {
  if (args.request.options?.timeoutMs !== undefined) {
    return args.request.options.timeoutMs
  }

  if (args.options.timeoutMs !== undefined) {
    return args.options.timeoutMs
  }

  if (args.request.mutation) {
    return DEFAULT_WRITE_TIMEOUT_MS
  }

  return DEFAULT_READ_TIMEOUT_MS
}

const buildHeaders = (args: {
  apiKey: string
  hasBody: boolean
  customHeaders?: Record<string, string>
}): Record<string, string> => {
  if (!args.hasBody) {
    return {
      Accept: 'application/json',
      'User-Agent': SDK_USER_AGENT,
      ...args.customHeaders,
      Authorization: `Bearer ${args.apiKey}`,
    }
  }

  return {
    Accept: 'application/json',
    'User-Agent': SDK_USER_AGENT,
    'Content-Type': 'application/json',
    ...args.customHeaders,
    Authorization: `Bearer ${args.apiKey}`,
  }
}

const getFetch = (options: HodleOptions): HodleFetch => {
  if (options.fetch) {
    return options.fetch
  }

  if (typeof globalThis.fetch === 'function') {
    return globalThis.fetch.bind(globalThis)
  }

  throw new HodleError({
    message:
      'No fetch implementation is available. Use Node.js 18.17 or newer, or pass options.fetch.',
  })
}

const getTransportSummary = (args: {
  timedOut: boolean
  aborted: boolean
  timeoutMs: number
  reason: string
}): string => {
  if (args.timedOut) {
    return `timed out after ${args.timeoutMs}ms`
  }

  if (args.aborted) {
    return 'was aborted by the caller'
  }

  return args.reason
}

export const createRequest = (options: HodleOptions): HodleRequest => {
  if (!options.apiKey.trim()) {
    throw new HodleError({ message: 'options.apiKey is required.' })
  }

  const baseUrl = resolveBaseUrl(options)
  const fetchImplementation = getFetch(options)

  return async <ResponseBody>(
    request: HodleRequestArgs,
  ): Promise<ResponseBody> => {
    const controller = new AbortController()
    const callerSignal = request.options?.signal
    const abortFromCaller = (): void => controller.abort(callerSignal?.reason)
    const timeoutMs = getTimeoutMs({ request, options })
    const timeoutReason = new DOMException(
      'Hodle request timed out',
      'TimeoutError',
    )
    const timeout = setTimeout(() => controller.abort(timeoutReason), timeoutMs)

    if (callerSignal?.aborted) {
      abortFromCaller()
    }

    callerSignal?.addEventListener('abort', abortFromCaller, { once: true })

    try {
      const response = await fetchImplementation(
        buildUrl({ baseUrl, path: request.path, query: request.query }),
        {
          method: request.method,
          headers: buildHeaders({
            apiKey: options.apiKey,
            hasBody: request.body !== undefined,
            customHeaders: request.options?.headers,
          }),
          body:
            request.body === undefined
              ? undefined
              : JSON.stringify(request.body),
          signal: controller.signal,
        },
      )
      const body = await parseResponse(response)

      if (!response.ok || isFailureBody(body)) {
        throw createApiError({ response, body, apiKey: options.apiKey })
      }

      return body as ResponseBody
    } catch (error) {
      if (error instanceof HodleError) {
        throw error
      }

      const timedOut = controller.signal.reason === timeoutReason
      const aborted = controller.signal.aborted
      const outcomeUnknown = request.mutation === true
      const reason = error instanceof Error ? error.message : 'unknown error'
      const safeReason = redactApiKey(reason, options.apiKey)
      const summary = getTransportSummary({
        timedOut,
        aborted,
        timeoutMs,
        reason: safeReason,
      })
      const retryGuidance = outcomeUnknown
        ? ' The operation outcome is UNKNOWN. Do not retry without reconciling it first.'
        : ''

      throw new HodleError({
        message: `Hodle API request ${summary}.${retryGuidance}`,
        outcomeUnknown,
        cause: new Error(safeReason),
      })
    } finally {
      clearTimeout(timeout)
      callerSignal?.removeEventListener('abort', abortFromCaller)
    }
  }
}
