import {isDisabled} from '../misc/isDisabled'
import {isElementType} from '../misc/isElementType'
import {getShadowRoot} from '../misc/shadow'

export function getActiveElement(
  document: Document | ShadowRoot,
): Element | null {
  const activeElement = document.activeElement

  const shadowRoot = activeElement && getShadowRoot(activeElement)
  if (shadowRoot) {
    const activeElementInShadowTree = getActiveElement(shadowRoot)
    if (activeElementInShadowTree) {
      return activeElementInShadowTree
    }
  } else if (activeElement && isElementType(activeElement, 'iframe')) {
    const contentDocument = (activeElement).contentDocument
    if (contentDocument) {
      return getActiveElement(contentDocument)
    }
  }
  // Browser does not yield disabled elements as document.activeElement - jsdom does
  if (isDisabled(activeElement)) {
    return document.ownerDocument
      // TODO: verify behavior in ShadowRoot
      ? /* istanbul ignore next */ document.ownerDocument.body
      : document.body
  }

  return activeElement
}

export function getActiveElementOrBody(document: Document): Element {
  return getActiveElement(document) ?? /* istanbul ignore next */ document.body
}
