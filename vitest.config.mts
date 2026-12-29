import {fileURLToPath} from 'node:url'
import {playwright} from '@vitest/browser-playwright'
import {defineConfig} from 'vitest/config'

const path = (p: string) => fileURLToPath(new URL(p, import.meta.url))

// Run the test suite in real browsers.
// `VITEST_BROWSERS=chromium,firefox,webkit npm run test:browser` selects the engines.
const browsers = (process.env.VITEST_BROWSERS ?? 'chromium')
  .split(',')
  .map(b => b.trim())
  .filter(Boolean) as Array<'chromium' | 'firefox' | 'webkit'>

export default defineConfig({
  resolve: {
    alias: [
      {find: /^#src$/, replacement: path('./src/index.ts')},
      {find: /^#src\//, replacement: path('./src/')},
      {find: /^#testHelpers$/, replacement: path('./tests/_helpers/index.ts')},
    ],
  },
  test: {
    globals: true,
    include: ['tests/**/*.{ts,tsx}'],
    exclude: [
      // Files/dirs starting with an underscore are helpers - see `jest.config.js`.
      'tests/**/_*',
      'tests/**/_*/**',
      '**/*.d.ts',
    ],
    setupFiles: ['./testenv/vitest.ts'],
    browser: {
      enabled: true,
      headless: true,
      provider: playwright(),
      instances: browsers.map(browser => ({browser})),
      screenshotFailures: false,
    },
  },
})
