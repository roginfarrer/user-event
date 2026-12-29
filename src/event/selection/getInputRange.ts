import {UISelectionRange} from '../../document'
import {getTargetTypeAndSelection} from './getTargetTypeAndSelection'

/**
 * Get the range that would be overwritten by input.
 */
export function getInputRange(
  focusNode: Node,
): UISelectionRange | Range | undefined {
  const typeAndSelection = getTargetTypeAndSelection(focusNode)

  if (typeAndSelection.type === 'input') {
    return typeAndSelection.selection
  } else if (typeAndSelection.type === 'contenteditable') {
    const composedRange = typeAndSelection.boundaries?.composedRange
    if (composedRange) {
      // The range of a selection in a shadow tree might not be exposed per `Selection.getRangeAt()`.
      // This range is not live. Changes have to be applied to the selection explicitly.
      const range = focusNode.ownerDocument?.createRange()
      range?.setStart(composedRange.startContainer, composedRange.startOffset)
      range?.setEnd(composedRange.endContainer, composedRange.endOffset)
      return range
    }

    // Multi-range on contenteditable edits the first selection instead of the last
    return typeAndSelection.selection?.getRangeAt(0)
  }
}
