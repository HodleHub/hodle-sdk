import type { HodleRequest } from './createRequest'
import { createRequest } from './createRequest'
import type {
  AccountStatementRequest,
  AccountStatementResponse,
  DepositCreateRequest,
  DepositCreateResponse,
  HodleOptions,
  HodleRequestOptions,
  KycCreateRequest,
  KycCreateResponse,
  KycGetRequest,
  KycGetResponse,
  KycImportTokenRequest,
  KycImportTokenResponse,
  LightningInvoiceCreateRequest,
  LightningInvoiceCreateResponse,
  PayoutCreateRequest,
  PayoutCreateResponse,
  PayoutGetResponse,
  QuoteRequest,
  QuoteResponse,
  SubAccountCreateRequest,
  SubAccountCreateResponse,
  SubAccountGetResponse,
  SubAccountListResponse,
  VerifyWebhookSignatureArgs,
  WalletGetRequest,
  WalletGetResponse,
  WalletKeysResponse,
  WalletTransferRequest,
  WalletTransferResponse,
} from './types'
import { verifyWebhookSignature } from './verifyWebhookSignature'

type SubaccountsResource = {
  create: (
    body: SubAccountCreateRequest,
    options?: HodleRequestOptions,
  ) => Promise<SubAccountCreateResponse>
  list: (options?: HodleRequestOptions) => Promise<SubAccountListResponse>
  retrieve: (
    subAccountId: string,
    options?: HodleRequestOptions,
  ) => Promise<SubAccountGetResponse>
}

type QuotesResource = {
  create: (
    body: QuoteRequest,
    options?: HodleRequestOptions,
  ) => Promise<QuoteResponse>
}

type KycResource = {
  retrieve: (
    query?: KycGetRequest,
    options?: HodleRequestOptions,
  ) => Promise<KycGetResponse>
  create: (
    body: KycCreateRequest,
    options?: HodleRequestOptions,
  ) => Promise<KycCreateResponse>
  importToken: (
    body: KycImportTokenRequest,
    options?: HodleRequestOptions,
  ) => Promise<KycImportTokenResponse>
}

type AccountsResource = {
  statement: (
    query?: AccountStatementRequest,
    options?: HodleRequestOptions,
  ) => Promise<AccountStatementResponse>
}

type WalletsResource = {
  retrieve: (
    query?: WalletGetRequest,
    options?: HodleRequestOptions,
  ) => Promise<WalletGetResponse>
  keys: (options?: HodleRequestOptions) => Promise<WalletKeysResponse>
  transfer: (
    body: WalletTransferRequest,
    options?: HodleRequestOptions,
  ) => Promise<WalletTransferResponse>
}

type PayoutsResource = {
  create: (
    body: PayoutCreateRequest,
    options?: HodleRequestOptions,
  ) => Promise<PayoutCreateResponse>
  retrieve: (
    transactionId: string,
    options?: HodleRequestOptions,
  ) => Promise<PayoutGetResponse>
}

type DepositsResource = {
  create: (
    body: DepositCreateRequest,
    options?: HodleRequestOptions,
  ) => Promise<DepositCreateResponse>
}

type LightningInvoicesResource = {
  create: (
    body: LightningInvoiceCreateRequest,
    options?: HodleRequestOptions,
  ) => Promise<LightningInvoiceCreateResponse>
}

type WebhooksResource = {
  verifySignature: (args: VerifyWebhookSignatureArgs) => boolean
}

const createSubaccountsResource = (
  request: HodleRequest,
): SubaccountsResource => ({
  create: (body, options) =>
    request({
      method: 'POST',
      path: '/api/subaccount',
      body,
      mutation: true,
      options,
    }),
  list: (options) =>
    request({ method: 'GET', path: '/api/subaccount', options }),
  retrieve: (subAccountId, options) =>
    request({
      method: 'GET',
      path: `/api/subaccount/${encodeURIComponent(subAccountId)}`,
      options,
    }),
})

const createQuotesResource = (request: HodleRequest): QuotesResource => ({
  create: (body, options) =>
    request({ method: 'POST', path: '/api/quote', body, options }),
})

const createKycResource = (request: HodleRequest): KycResource => ({
  retrieve: (query = {}, options) =>
    request({ method: 'GET', path: '/api/kyc', query: { ...query }, options }),
  create: (body, options) =>
    request({
      method: 'POST',
      path: '/api/kyc',
      body,
      mutation: true,
      options,
    }),
  importToken: (body, options) =>
    request({
      method: 'POST',
      path: '/api/kyc/import-token',
      body,
      mutation: true,
      options,
    }),
})

const createAccountsResource = (request: HodleRequest): AccountsResource => ({
  statement: (query = {}, options) =>
    request({
      method: 'GET',
      path: '/api/account/statement',
      query: { ...query },
      options,
    }),
})

const createWalletsResource = (request: HodleRequest): WalletsResource => ({
  retrieve: (query = {}, options) =>
    request({
      method: 'GET',
      path: '/api/wallet',
      query: { ...query },
      options,
    }),
  keys: (options) =>
    request({ method: 'POST', path: '/api/wallet/keys', options }),
  transfer: (body, options) =>
    request({
      method: 'POST',
      path: '/api/wallet/transfer',
      body,
      mutation: true,
      options,
    }),
})

const createPayoutsResource = (request: HodleRequest): PayoutsResource => ({
  create: (body, options) =>
    request({
      method: 'POST',
      path: '/api/wallet/payout',
      body,
      mutation: true,
      options,
    }),
  retrieve: (transactionId, options) =>
    request({
      method: 'GET',
      path: `/api/wallet/payout/${encodeURIComponent(transactionId)}`,
      options,
    }),
})

const createDepositsResource = (request: HodleRequest): DepositsResource => ({
  create: (body, options) =>
    request({
      method: 'POST',
      path: '/api/deposit/asset',
      body,
      mutation: true,
      options,
    }),
})

const createLightningInvoicesResource = (
  request: HodleRequest,
): LightningInvoicesResource => ({
  create: (body, options) =>
    request({
      method: 'POST',
      path: '/api/lightning/invoice',
      body,
      mutation: true,
      options,
    }),
})

/** Official Node.js client for the Hodle Platform API. */
export class Hodle {
  public subaccounts: SubaccountsResource
  public quotes: QuotesResource
  public kyc: KycResource
  public accounts: AccountsResource
  public wallets: WalletsResource
  public payouts: PayoutsResource
  public deposits: DepositsResource
  public lightningInvoices: LightningInvoicesResource
  public webhooks: WebhooksResource

  public constructor(options: HodleOptions) {
    const request = createRequest(options)

    this.subaccounts = createSubaccountsResource(request)
    this.quotes = createQuotesResource(request)
    this.kyc = createKycResource(request)
    this.accounts = createAccountsResource(request)
    this.wallets = createWalletsResource(request)
    this.payouts = createPayoutsResource(request)
    this.deposits = createDepositsResource(request)
    this.lightningInvoices = createLightningInvoicesResource(request)
    this.webhooks = { verifySignature: verifyWebhookSignature }
  }
}
