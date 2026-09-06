import type { components, operations } from './generated/openapi'

export type HodleEnvironment = 'production' | 'sandbox'

export type HodleFetch = (
  input: string | URL,
  init?: RequestInit,
) => Promise<Response>

export type HodleOptions = {
  apiKey: string
  environment?: HodleEnvironment
  baseUrl?: string
  timeoutMs?: number
  fetch?: HodleFetch
}

export type HodleRequestOptions = {
  signal?: AbortSignal
  timeoutMs?: number
  headers?: Record<string, string>
}

export type ApiErrorDetail = {
  field?: string
  message?: string
}

type GeneratedSubAccountCreateRequest =
  components['schemas']['SubAccountCreateRequest']

export type SubAccountCreateRequest = Omit<
  GeneratedSubAccountCreateRequest,
  'accountType'
> & {
  accountType?: GeneratedSubAccountCreateRequest['accountType']
}
export type SubAccountCreateResponse =
  components['schemas']['SubAccountCreateResponse']
export type SubAccountListResponse =
  components['schemas']['SubAccountListResponse']
export type SubAccountGetResponse = Record<string, unknown>

export type QuoteRequest = components['schemas']['QuoteRequest']
export type QuoteResponse = components['schemas']['QuoteResponse']

export type KycGetRequest = NonNullable<
  operations['kycGet']['parameters']['query']
>
export type KycGetResponse = components['schemas']['KycGetResponse']
export type KycCreateRequest =
  | components['schemas']['KycCreateRequest']
  | components['schemas']['KycSubmitFormRequest']
export type KycCreateResponse = components['schemas']['KycCreateResponse']
export type KycImportTokenRequest =
  components['schemas']['KycImportTokenRequest']
export type KycImportTokenResponse =
  components['schemas']['KycImportTokenResponse']

export type AccountStatementRequest = NonNullable<
  operations['accountStatement']['parameters']['query']
>
export type AccountStatementResponse =
  components['schemas']['AccountStatementResponse']

export type WalletGetRequest = NonNullable<
  operations['walletGet']['parameters']['query']
>
export type WalletGetResponse = components['schemas']['WalletGetResponse']
export type WalletKeysResponse = components['schemas']['WalletKeysResponse']
export type WalletTransferRequest =
  components['schemas']['WalletTransferRequest']
export type WalletTransferResponse =
  components['schemas']['WalletTransferResponse']

export type PayoutCreateRequest = components['schemas']['WalletPayoutRequest']
export type PayoutCreateResponse = components['schemas']['WalletPayoutResponse']
export type PayoutGetResponse =
  components['schemas']['WalletPayoutStatusResponse']

export type DepositCreateRequest = components['schemas']['DepositAssetRequest']
export type DepositCreateResponse =
  components['schemas']['DepositAssetResponse']

export type LightningInvoiceCreateRequest =
  components['schemas']['LightningInvoiceRequest']
export type LightningInvoiceCreateResponse =
  components['schemas']['LightningInvoiceResponse']

export type WebhookPayload = components['schemas']['WebhookPayload']

export type VerifyWebhookSignatureArgs = {
  rawBody: string | Uint8Array
  signature: string
  timestamp: string
  secret: string
  toleranceSeconds?: number
  now?: Date
}
