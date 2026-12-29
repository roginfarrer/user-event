import {isShadowRoot} from '../../utils'

/**
 * Replace the document selection with a range.
 */
export function setDocumentSelectionRange(document: Document, range: Range) {
  const selection = document.getSelection()

  if (isShadowRoot(range.startContainer.getRootNode())) {
    // Safari ignores `Selection.addRange()` if the range is inside of a shadow tree.
    selection?.setBaseAndExtent(
      range.startContainer,
      range.startOffset,
      range.endContainer,
      range.endOffset,
    )
  } else {
    selection?.removeAllRanges()
    selection?.addRange(range.cloneRange())
  }
}
