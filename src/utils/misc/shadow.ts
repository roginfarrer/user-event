/**
 * Closed shadow roots are not exposed per `Element.shadowRoot`.
 * We can only learn about them if we stumble upon a node inside of them.
 */
const closedShadowRoots = new WeakMap<Element, ShadowRoot>()
const closedShadowRootListeners: Array<(shadowRoot: ShadowRoot) => void> = []

/**
 * Add a callback for when a closed shadow root is discovered.
 */
export function onClosedShadowRoot(callback: (shadowRoot: ShadowRoot) => void) {
  closedShadowRootListeners.push(callback)
}

export function isShadowRoot(node: Node | null | undefined): node is ShadowRoot {
  return !!node && node.nodeType === 11 && 'host' in node
}

/**
 * Get the shadow root of a shadow host.
 *
 * A closed shadow root is only returned
 * if `getContainingShadowRoots()` has been called with a node inside of it before.
 */
export function getShadowRoot(element: Element): ShadowRoot | null {
  return element.shadowRoot ?? closedShadowRoots.get(element) ?? null
}

/**
 * Get the shadow roots which contain the node - starting with the innermost.
 */
export function getContainingShadowRoots(node: Node): ShadowRoot[] {
  const roots: ShadowRoot[] = []
  for (
    let root = node.getRootNode();
    isShadowRoot(root);
    root = root.host.getRootNode()
  ) {
    roots.push(root)
    if (!root.host.shadowRoot && !closedShadowRoots.has(root.host)) {
      closedShadowRoots.set(root.host, root)
      closedShadowRootListeners.forEach(callback => callback(root as ShadowRoot))
    }
  }
  return roots
}

/**
 * Determine if the shadow host forwards focus into its shadow tree.
 */
export function delegatesFocus(
  element: Element,
): element is Element & {shadowRoot: ShadowRoot} {
  return !!getShadowRoot(element)?.delegatesFocus
}

export function isSlotElement(element: Element): element is HTMLSlotElement {
  return element.localName === 'slot' && isShadowRoot(element.getRootNode())
}

/**
 * Get the slot an element is assigned to.
 */
export function getAssignedSlot(element: Element): HTMLSlotElement | null {
  if (element.assignedSlot) {
    return element.assignedSlot
  }

  // `assignedSlot` does not expose slots in closed shadow trees.
  const root = element.parentElement && closedShadowRoots.get(element.parentElement)
  if (root) {
    return (
      Array.from(root.querySelectorAll('slot')).find(slot =>
        slot.assignedElements().includes(element),
      ) ?? null
    )
  }

  return null
}

/**
 * Get the parent of an element in the flat tree.
 *
 * The flat tree is the tree that is rendered and that the user interacts with:
 * Slotted elements are children of their slot
 * and the children of a shadow root are children of the shadow host.
 *
 * An element which is not part of the flat tree
 * - because its parent is a shadow host that has no slot for it -
 * falls back to its parent in the node tree.
 */
export function getFlatTreeParent(element: Element): Element | null {
  const slot = getAssignedSlot(element)
  if (slot) {
    return slot
  }

  const parent = element.parentNode
  return isShadowRoot(parent) ? parent.host : element.parentElement
}

/**
 * Determine if an element is part of the flat tree of its document.
 *
 * Children of a shadow host are only rendered if they are assigned to a slot,
 * and the children of a slot are only rendered if there are no assigned nodes.
 */
export function isInFlatTree(element: Element): boolean {
  for (let el: Element | null = element; el; el = getFlatTreeParent(el)) {
    const parent = el.parentElement
    if (!parent) {
      continue
    } else if (getShadowRoot(parent)) {
      if (!getAssignedSlot(el)) {
        return false
      }
    } else if (isSlotElement(parent) && parent.assignedNodes().length > 0) {
      return false
    }
  }
  return true
}

/**
 * Determine if `node` is a descendant of `root`
 * or of a shadow tree nested in `root`.
 */
export function isShadowIncludingDescendant(
  node: Node,
  root: Node,
): boolean {
  for (let n: Node | null = node; n; n = isShadowRoot(n) ? n.host : n.parentNode) {
    if (n === root) {
      return true
    }
  }
  return false
}

/**
 * Query elements in the tree of an element including nested shadow trees.
 */
export function querySelectorAllDeep<T extends Element = Element>(
  container: Element | ShadowRoot,
  selector: string,
): T[] {
  const found: T[] = []
  const queryIn = (parent: Element | ShadowRoot) => {
    found.push(...Array.from(parent.querySelectorAll<T>(selector)))
    Array.from(parent.querySelectorAll('*')).forEach(el => {
      const root = getShadowRoot(el)
      if (root) {
        queryIn(root)
      }
    })
  }
  const ownRoot = 'host' in container ? null : getShadowRoot(container)
  if (ownRoot) {
    queryIn(ownRoot)
  }
  queryIn(container)

  return found
}
