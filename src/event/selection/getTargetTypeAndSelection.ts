import {getUISelection} from '../../document'
import {getContentEditable, hasOwnSelection} from '../../utils'
import {getSelectionBoundaries} from './getSelectionBoundaries'

/**
 * Determine which selection logic and selection ranges to consider.
 */
export function getTargetTypeAndSelection(node: Node) {
  const element = getElement(node)

  if (element && hasOwnSelection(element)) {
    return {
      type: 'input',
      selection: getUISelection(element),
    } as const
  }

  const selection = element?.ownerDocument.getSelection()
  const boundaries = selection
    ? getSelectionBoundaries(selection, node)
    : undefined

  // It is possible to extend a single-range selection into a contenteditable.
  // This results in the range acting like a range outside of contenteditable.
  const isCE =
    getContentEditable(node) &&
    boundaries?.anchorNode &&
    getContentEditable(boundaries.anchorNode)

  return {
    type: isCE ? 'contenteditable' : 'default',
    selection,
    boundaries,
  } as const
}

function getElement(node: Node) {
  return node.nodeType === 1 ? (node as Element) : node.parentElement
}
