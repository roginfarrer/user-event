import {getFlatTreeParent} from './shadow'

/**
 * Find the closest element in the flat tree.
 *
 * This crosses shadow boundaries:
 * The parent of a slotted element is its slot
 * and the parent of the children of a shadow root is the shadow host.
 */
export function findClosest<T extends Element>(
  element: Element,
  callback: (e: Element) => e is T,
): T | undefined {
  let el: Element | null = element
  do {
    if (callback(el)) {
      return el
    }
    el = getFlatTreeParent(el)
  } while (el && el !== element.ownerDocument.body)
  return undefined
}
