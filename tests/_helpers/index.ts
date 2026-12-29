// this is pretty helpful:
// https://codesandbox.io/s/quizzical-worker-eo909

import {configure, getConfig} from '@testing-library/dom'

export {render, setup} from './setup'
export {addEventListener, addListeners} from './listeners'
export {
  attachDeclarativeShadowRoots,
  deepQuery,
  deepQueryAll,
  getDeepActiveElement,
  getElementName,
  getShadowRoot,
} from './shadow'

export function isJsdomEnv() {
  return window.navigator.userAgent.includes(' jsdom/')
}

/**
 * Reset the DTL wrappers
 *
 * Framework libraries configure the wrappers in DTL as side effect when being imported.
 * In the Toolbox testenvs that side effect is triggered by including the library as a setup file.
 */
export function resetWrappers() {
  // eslint-disable-next-line @typescript-eslint/unbound-method
  const {asyncWrapper, eventWrapper} = {...getConfig()}

  configure({
    asyncWrapper: (cb: () => Promise<unknown>) => cb(),
    eventWrapper: (cb: () => void) => cb(),
  })

  return () => configure({
    asyncWrapper,
    eventWrapper,
  })
}

/**
 * Declare a test for behavior that can only be observed in a browser.
 *
 * E.g. jsdom does not implement `delegatesFocus`
 * and does not allow the document selection to be inside of a shadow tree.
 */
export const testInBrowser = ((...args: Parameters<typeof test>) => {
  // `test` is resolved per call, as the Toolbox runner replaces the global in every `describe`.
  if (!isJsdomEnv()) {
    return test(...args)
  }
  // Report the test as skipped if the environment supports it.
  const skip = (test as {skip?: typeof test}).skip
  return skip?.(...args)
}) as typeof test
