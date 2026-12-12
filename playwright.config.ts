import { defineConfig, devices } from '@playwright/test'

const port = 4173
const baseURL = `http://localhost:${port}`
const pagesURL = 'http://127.0.0.1:4174/BeChat/'
const pagesSpec = '**/pages.spec.ts'
const desktop = {
  ...devices['Desktop Chrome'],
  channel: process.env.BECHAT_CHROMIUM_CHANNEL,
}
const iphone = devices['iPhone 13']

export default defineConfig({
  testDir: './e2e',
  forbidOnly: Boolean(process.env.CI),
  workers: 2,
  reporter: process.env.CI ? [['line'], ['html', { open: 'never' }]] : 'list',
  use: { baseURL, colorScheme: 'light', trace: 'retain-on-failure' },
  projects: [
    {
      name: 'desktop-chromium',
      testIgnore: pagesSpec,
      use: desktop,
    },
    { name: 'iphone-webkit', testIgnore: pagesSpec, use: iphone },
    {
      name: 'pages-chromium',
      testMatch: [pagesSpec, '**/auth-demo.spec.ts'],
      use: { ...desktop, baseURL: pagesURL },
    },
    {
      name: 'pages-webkit',
      testMatch: [pagesSpec, '**/auth-demo.spec.ts'],
      use: { ...iphone, baseURL: pagesURL },
    },
  ],
  webServer: [
    {
      command: `npm run preview -- --host localhost --port ${port} --strictPort`,
      url: baseURL,
      reuseExistingServer: false,
    },
    {
      command: 'node e2e/static-server.ts',
      url: pagesURL,
      reuseExistingServer: false,
    },
  ],
})
