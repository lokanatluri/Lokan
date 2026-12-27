import { defineConfig } from '@playwright/test'

const baseURL = 'http://127.0.0.1:3049'
export default defineConfig({
  testDir: './test',
  testMatch: '**/*.spec.js',
  workers: 1,
  use: { baseURL, channel: 'chrome' },
  webServer: {
    command: 'node server.mjs',
    env: { SHOP_DB: ':memory:', PORT: '3049' },
    url: baseURL,
  },
})
