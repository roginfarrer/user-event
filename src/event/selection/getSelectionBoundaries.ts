import {getContainingShadowRoots} from '../../utils'

export interface SelectionBoundaries {
  anchorNode: Node | null
  anchorOffset: number
  focusNode: Node | null
  focusOffset: number
  isCollapsed: boolean
  /**
   * The range of the selection in the shadow trees of the context node.
   * This is only set if it could not be read from the `Selection` object directly.
   */
  composedRange?: StaticRange
}

// `Selection.getComposedRanges()` and `Selection.direction` are missing in older type definitions.
interface ComposedSelection {
  direction?: 'forward' | 'backward' | 'none'
  getComposedRanges?(
    ...args: [{shadowRoots: ShadowRoot[]}] | ShadowRoot[]
  ): StaticRange[]
}

/**
 * Read the boundaries of the document selection as they appear to a node.
 *
 * The properties of a `Selection` are retargeted if the selection is inside of a shadow tree,
 * so that `Selection.anchorNode` might be the parent of the shadow host
 * instead of the node in the shadow tree that the selection starts at.
 * Browsers are inconsistent whether and when they do this.
 * The real boundaries are only exposed to those who know the shadow root.
 */
export function getSelectionBoundaries(
  selection: Selection,
  context: Node,
): SelectionBoundaries {
  const composedRange = getComposedRange(selection, context)

  if (!composedRange) {
    return {
      anchorNode: selection.anchorNode,
      anchorOffset: selection.anchorOffset,
      focusNode: selection.focusNode,
      focusOffset: selection.focusOffset,
      isCollapsed: selection.isCollapsed,
    }
  }

  const start = {
    node: composedRange.startContainer,
    offset: composedRange.startOffset,
  }
  const end = {
    node: composedRange.endContainer,
    offset: composedRange.endOffset,
  }
  const [anchor, focus] = isBackward(selection, composedRange)
    ? [end, start]
    : [start, end]

  return {
    anchorNode: anchor.node,
    anchorOffset: anchor.offset,
    focusNode: focus.node,
    focusOffset: focus.offset,
    isCollapsed: composedRange.collapsed,
    composedRange,
  }
}

function getComposedRange(selection: Selection & ComposedSelection, context: Node) {
  const shadowRoots = getContainingShadowRoots(context)
  if (!shadowRoots.length || typeof selection.getComposedRanges !== 'function') {
    return undefined
  }

  try {
    return selection.getComposedRanges({shadowRoots})[0]
  } catch {
    // The first implementations expected the shadow roots as rest parameter.
    /* istanbul ignore next */
    return selection.getComposedRanges(...shadowRoots)[0]
  }
}

function isBackward(selection: Selection & ComposedSelection, range: StaticRange) {
  if (range.collapsed) {
    return false
  } else if (selection.direction) {
    return selection.direction === 'backward'
  }
  /* istanbul ignore next */
  return (
    selection.anchorNode === range.endContainer &&
    selection.anchorOffset === range.endOffset
  )
}
