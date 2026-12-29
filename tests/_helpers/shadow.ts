const shadowRoots = new WeakMap<Element, ShadowRoot>()

/**
 * Attach the shadow trees declared per `<template shadowrootmode="open|closed">`.
 *
 * `Element.innerHTML` does not attach declarative shadow roots
 * and `setHTMLUnsafe()` is not available in every environment.
 */
export function attachDeclarativeShadowRoots(container: ParentNode) {
  container
    .querySelectorAll<HTMLTemplateElement>('template[shadowrootmode]')
    .forEach(template => {
      const host = template.parentElement
      if (!host) {
        return
      }
      const root = host.attachShadow({
        mode: template.getAttribute('shadowrootmode') as ShadowRootMode,
        delegatesFocus: template.hasAttribute('shadowrootdelegatesfocus'),
      })
      root.append(template.content)
      template.remove()
      shadowRoots.set(host, root)

      attachDeclarativeShadowRoots(root)
    })
}

/**
 * Get the shadow root of an element.
 *
 * This includes closed shadow roots created per `attachDeclarativeShadowRoots()`.
 */
export function getShadowRoot(host: Element) {
  return shadowRoots.get(host) ?? host.shadowRoot
}

/**
 * Query elements in the document including those in shadow trees.
 */
export function deepQueryAll<T extends Element = HTMLElement>(
  selector: string,
  container: ParentNode = document,
): T[] {
  const found = Array.from(container.querySelectorAll<T>(selector))
  container.querySelectorAll('*').forEach(el => {
    const root = getShadowRoot(el)
    if (root) {
      found.push(...deepQueryAll<T>(selector, root))
    }
  })
  return found
}

export function deepQuery<T extends Element = HTMLElement>(
  selector: string,
  container: ParentNode = document,
): T {
  const found = deepQueryAll<T>(selector, container)
  if (found.length !== 1) {
    throw new Error(
      `Expected exactly one element for "${selector}", but found ${found.length}`,
    )
  }
  return found[0]
}

/**
 * Get the focused element, descending into shadow trees.
 */
export function getDeepActiveElement(
  root: Document | ShadowRoot = document,
): Element | null {
  const active = root.activeElement
  const shadowRoot = active && getShadowRoot(active)
  return (shadowRoot && getDeepActiveElement(shadowRoot)) ?? active
}

/**
 * Describe an element per its id or tag name.
 */
export function getElementName(element: Element | null) {
  return element ? element.id || element.tagName.toLowerCase() : null
}
