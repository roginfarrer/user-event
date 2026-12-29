/**
 * Test environment for Vitest in browser mode.
 *
 * The test files are shared with the Jest and Toolbox environments
 * and rely on the globals declared in `./types/index.d.ts`.
 */
import * as matchers from '@testing-library/jest-dom/matchers'
import {beforeEach, expect, vi} from 'vitest'
import {server} from 'vitest/browser'
import {knownIssues} from './vitest.known-issues'

Object.assign(globalThis, {
  global: globalThis,
  mocks: vi,
  timers: vi,
  jest: vi,
})

expect.extend(matchers as never)

// Replace the inline snapshot matchers with the implementation of the Toolbox environment:
// - `getEventSnapshot()` and friends return objects with a `snapshot` property.
// - The snapshots are written without quotes.
// - Errors are matched per message.
// This import has to be dynamic as it extends the global `expect`.
await import('./modules/inlineSnapshot.js' as string)

// Skip the tests that are known to fail in the browser - see `./vitest.known-issues.ts`
const skipped = new Set(knownIssues[server.browser])
beforeEach(context => {
  const names = [context.task.name]
  for (let suite = context.task.suite; suite; suite = suite.suite) {
    if (suite.name !== context.task.file.name) {
      names.unshift(suite.name)
    }
  }
  names.unshift(context.task.file.name)

  if (skipped.has(names.join(' > '))) {
    context.skip(`known issue in ${server.browser}`)
  }
})
