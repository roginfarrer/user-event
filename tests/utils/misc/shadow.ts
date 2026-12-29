import {
  findClosest,
  getAssignedSlot,
  getContainingShadowRoots,
  getFlatTreeParent,
  getShadowRoot,
  getTreeDiff,
  isInFlatTree,
  isShadowIncludingDescendant,
  isVisible,
  querySelectorAllDeep,
} from '#src/utils'
import {
  deepQuery,
  getElementName,
  getShadowRoot as getTestShadowRoot,
  render,
} from '#testHelpers'

function renderTree(mode: 'open' | 'closed' = 'open') {
  render(
    `
      <div id="h">
        <template shadowrootmode="${mode}">
          <div id="w"><slot id="slot"><span id="fallback"></span></slot></div>
          <slot id="named" name="named"><span id="namedFallback"></span></slot>
          <span id="s"></span>
        </template>
        <span id="l"><b id="lc"></b></span>
        <span id="unassigned" slot="missing"></span>
      </div>
    `,
    {focus: false},
  )
}

test('get parent in the flat tree', () => {
  renderTree()

  expect(getFlatTreeParent(deepQuery('#s'))).toBe(deepQuery('#h'))
  expect(getFlatTreeParent(deepQuery('#w'))).toBe(deepQuery('#h'))
  expect(getFlatTreeParent(deepQuery('#slot'))).toBe(deepQuery('#w'))
  expect(getFlatTreeParent(deepQuery('#l'))).toBe(deepQuery('#slot'))
  expect(getFlatTreeParent(deepQuery('#lc'))).toBe(deepQuery('#l'))
  expect(getFlatTreeParent(deepQuery('#unassigned'))).toBe(deepQuery('#h'))
  expect(getFlatTreeParent(document.documentElement)).toBe(null)
})

test('determine if element is part of the flat tree', () => {
  renderTree()

  expect(isInFlatTree(deepQuery('#s'))).toBe(true)
  expect(isInFlatTree(deepQuery('#l'))).toBe(true)
  expect(isInFlatTree(deepQuery('#lc'))).toBe(true)
  expect(isInFlatTree(deepQuery('#namedFallback'))).toBe(true)
  expect(isInFlatTree(deepQuery('#fallback'))).toBe(false)
  expect(isInFlatTree(deepQuery('#unassigned'))).toBe(false)

  expect(isVisible(deepQuery('#lc'))).toBe(true)
  expect(isVisible(deepQuery('#fallback'))).toBe(false)
  expect(isVisible(deepQuery('#unassigned'))).toBe(false)
})

test('find closest element in the flat tree', () => {
  renderTree()
  const isElement =
    (id: string) =>
      (el: Element): el is Element =>
        el.id === id

  expect(findClosest(deepQuery('#lc'), isElement('w'))).toBe(deepQuery('#w'))
  expect(findClosest(deepQuery('#lc'), isElement('h'))).toBe(deepQuery('#h'))
  expect(findClosest(deepQuery('#s'), isElement('h'))).toBe(deepQuery('#h'))
  expect(findClosest(deepQuery('#s'), isElement('w'))).toBe(undefined)
})

test('compare ancestors in the flat tree', () => {
  renderTree()
  const names = (elements: readonly Element[]) =>
    elements.map(getElementName).join(' ')

  const [a, b, common] = getTreeDiff(deepQuery('#s'), deepQuery('#lc'))

  expect(names(a)).toBe('s')
  expect(names(b)).toBe('lc l slot w')
  expect(common[0]).toBe(deepQuery('#h'))
})

test('query elements in nested shadow trees', () => {
  render(
    `
      <div id="h">
        <template shadowrootmode="open">
          <span id="a"></span>
          <div id="h2"><template shadowrootmode="open"><span id="b"></span></template></div>
        </template>
        <span id="c"></span>
      </div>
    `,
    {focus: false},
  )

  expect(
    querySelectorAllDeep(deepQuery('#h'), 'span').map(getElementName).sort(),
  ).toEqual(['a', 'b', 'c'])
})

test('determine if node is in shadow tree of another', () => {
  renderTree()
  const root = getTestShadowRoot(deepQuery('#h')) as ShadowRoot

  expect(isShadowIncludingDescendant(deepQuery('#s'), deepQuery('#h'))).toBe(true)
  expect(isShadowIncludingDescendant(deepQuery('#s'), root)).toBe(true)
  expect(isShadowIncludingDescendant(deepQuery('#l'), root)).toBe(false)
  expect(isShadowIncludingDescendant(deepQuery('#h'), deepQuery('#s'))).toBe(false)
})

test('closed shadow trees are opaque until an element inside is known', () => {
  renderTree('closed')
  const host = deepQuery('#h')

  expect(getShadowRoot(host)).toBe(null)
  expect(getAssignedSlot(deepQuery('#l'))).toBe(null)
  expect(getFlatTreeParent(deepQuery('#l'))).toBe(host)
  // The parent of an element in the shadow tree can be determined without knowing the shadow root.
  expect(getFlatTreeParent(deepQuery('#w'))).toBe(host)

  expect(getContainingShadowRoots(deepQuery('#s'))).toEqual([
    getTestShadowRoot(host),
  ])

  expect(getShadowRoot(host)).toBe(getTestShadowRoot(host))
  expect(getAssignedSlot(deepQuery('#l'))).toBe(deepQuery('#slot'))
  expect(getFlatTreeParent(deepQuery('#l'))).toBe(deepQuery('#slot'))
  expect(isInFlatTree(deepQuery('#unassigned'))).toBe(false)
})
