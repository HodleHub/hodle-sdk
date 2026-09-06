import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'
import * as sdk from '../index'

it('exports the installable public contract', () => {
  expect(sdk.Hodle).toBeTypeOf('function')
  expect(sdk.HodleError).toBeTypeOf('function')
  expect(sdk.verifyWebhookSignature).toBeTypeOf('function')
})

it('declares dual-module npm exports and public access', () => {
  const packageUrl = new URL('../../package.json', import.meta.url)
  const metadata = JSON.parse(readFileSync(packageUrl, 'utf8'))

  expect(metadata).toMatchObject({
    name: '@hodle/sdk',
    version: '0.1.0',
    main: './dist/index.cjs',
    module: './dist/index.js',
    types: './dist/index.d.ts',
    publishConfig: { access: 'public' },
  })
  expect(metadata.private).toBeUndefined()
})
