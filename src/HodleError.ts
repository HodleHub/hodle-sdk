import type { ApiErrorDetail } from './types'

export type HodleErrorArgs = {
  message: string
  status?: number
  code?: string
  details?: Array<ApiErrorDetail>
  requestId?: string
  retryAfter?: number
  outcomeUnknown?: boolean
  cause?: unknown
}

/** Error returned for rejected API calls and failed network requests. */
export class HodleError extends Error {
  public status: number | undefined
  public code: string | undefined
  public details: Array<ApiErrorDetail> | undefined
  public requestId: string | undefined
  public retryAfter: number | undefined
  public outcomeUnknown: boolean

  public constructor(args: HodleErrorArgs) {
    super(args.message, { cause: args.cause })

    this.name = 'HodleError'
    this.status = args.status
    this.code = args.code
    this.details = args.details
    this.requestId = args.requestId
    this.retryAfter = args.retryAfter
    this.outcomeUnknown = args.outcomeUnknown ?? false
  }
}
