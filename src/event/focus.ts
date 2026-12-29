import {
  delegatesFocus,
  getActiveElement,
  getContainingShadowRoots,
  getFlatTreeParent,
  getFocusDelegate,
  getShadowRoot,
  isFocusable,
  isShadowIncludingDescendant,
} from '../utils'
import {updateSelectionOnFocus} from './selection'
import {wrapEvent} from './wrapEvent'

// Browsers do not dispatch FocusEvent if the document does not have focus.
// TODO: simulate FocusEvent in browsers

/**
 * Focus closest focusable element.
 */
export function focusElement(element: Element) {
  // Closed shadow trees are only known after we stumble upon an element inside of them.
  getContainingShadowRoots(element)

  const body = element.ownerDocument.body
  const activeElement = getActiveElement(element.ownerDocument)
  const target = getFocusTarget(element, activeElement)

  if ((target ?? body) === activeElement) {
    return
  } else if (target) {
    wrapEvent(() => target.focus(), element)
  } else {
    wrapEvent(() => (activeElement as HTMLElement | null)?.blur(), element)
  }

  updateSelectionOnFocus(target ?? body)
}

/**
 * Find the element that receives focus when the user interacts with an element.
 *
 * The closest focusable element is searched in the flat tree,
 * so that an element in a shadow tree might move focus to the shadow host or one of its ancestors
 * and a slotted element might move focus to an element in the shadow tree.
 */
function getFocusTarget(element: Element, activeElement: Element | null) {
  for (
    let el: Element | null = element;
    el && el !== element.ownerDocument.body;
    el = getFlatTreeParent(el)
  ) {
    if (delegatesFocus(el)) {
      const shadowRoot = getShadowRoot(el) as ShadowRoot

      // The focus is retained if it already is inside of the shadow tree.
      if (activeElement && isShadowIncludingDescendant(activeElement, shadowRoot)) {
        return activeElement as HTMLElement
      }

      // A shadow host with `delegatesFocus` is never focused itself.
      // If there is no element that could receive focus in its shadow tree,
      // the behavior is not consistent across browsers:
      // Firefox falls back to the closest focusable ancestor of the shadow host.
      // Chrome and Safari move the focus to `document.body`.
      // We follow the implementation of Chrome and Safari.
      return getFocusDelegate(shadowRoot)
    } else if (isFocusable(el)) {
      return el
    }
  }
  return undefined
}

export function blurElement(element: Element) {
  if (!isFocusable(element)) return

  const wasActive = getActiveElement(element.ownerDocument) === element
  if (!wasActive) return

  wrapEvent(() => element.blur(), element)
}
