import {getWindow} from './getWindow'
import {getFlatTreeParent, isInFlatTree} from './shadow'

export function isVisible(element: Element): boolean {
  const window = getWindow(element)

  // Elements that are not assigned to a slot of their shadow host are not rendered.
  if (!isInFlatTree(element)) {
    return false
  }

  for (
    let el: Element | null = element;
    el?.ownerDocument;
    el = getFlatTreeParent(el)
  ) {
    const {display, visibility} = window.getComputedStyle(el)
    if (display === 'none') {
      return false
    }
    if (visibility === 'hidden') {
      return false
    }
  }

  return true
}
