// hodle-coding: scaffolded by phase 4 for intent create-node-sdk
// plan: knowledge/plans/create-node-sdk.md
// execute by: phase 5

import { defineConfig } from 'tsup'

export default defineConfig({
  entry: ['src/index.ts'],
  format: ['esm', 'cjs'],
  target: 'node18',
  dts: true,
  clean: true,
  sourcemap: true,
})
