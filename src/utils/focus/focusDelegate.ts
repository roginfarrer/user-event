import {isDisabled} from '../misc/isDisabled'
import {isVisible} from '../misc/isVisible'
import {delegatesFocus, getShadowRoot} from '../misc/shadow'
import {isFocusable} from './isFocusable'

/**
 * Get the element that receives the focus
 * when a shadow host with `delegatesFocus: true` is asked to take it.
 *
 * @see https://html.spec.whatwg.org/multipage/interaction.html#focus-delegate
 */
export function getFocusDelegate(shadowRoot: ShadowRoot): HTMLElement | undefined {
  const descendants = Array.from(shadowRoot.querySelectorAll('*'))

  // An element with `autofocus` takes precedence over the first focusable element.
  return (
    findFocusDelegate(descendants.filter(el => el.hasAttribute('autofocus'))) ??
    findFocusDelegate(descendants)
  )
}

/**
 * Pick the element that receives the focus from the descendants of a shadow root.
 *
 * `elements` are in tree order. Slotted elements are not descendants of the shadow root,
 * so they are not in this list even if they are rendered first.
 */
function findFocusDelegate(elements: Element[]): HTMLElement | undefined {
  for (const el of elements) {
    if (delegatesFocus(el)) {
      // A nested shadow host delegating focus is never focused itself.
      const delegate = getFocusDelegate(getShadowRoot(el) as ShadowRoot)
      if (delegate) {
        return delegate
      }
    } else if (isFocusable(el) && !isDisabled(el) && isVisible(el)) {
      return el
    }
  }
  return undefined
}
