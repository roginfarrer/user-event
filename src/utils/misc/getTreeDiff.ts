import {getFlatTreeParent} from './shadow'

/**
 * Compare the ancestors of two elements in the flat tree.
 */
export function getTreeDiff(a: Element | null, b: Element | null) {
  const treeA = []
  for (let el = a; el; el = getFlatTreeParent(el)) {
    treeA.push(el)
  }
  const treeB = []
  for (let el = b; el; el = getFlatTreeParent(el)) {
    treeB.push(el)
  }
  let i = 0
  for (; ; i++) {
    if (
      i >= treeA.length ||
      i >= treeB.length ||
      treeA[treeA.length - 1 - i] !== treeB[treeB.length - 1 - i]
    ) {
      break
    }
  }
  return [
    treeA.slice(0, treeA.length - i),
    treeB.slice(0, treeB.length - i),
    treeB.slice(treeB.length - i),
  ] as const
}
