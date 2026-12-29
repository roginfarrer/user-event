import cases from 'jest-in-case'
import {
  deepQuery,
  getDeepActiveElement,
  getElementName,
  isJsdomEnv,
  setup,
  testInBrowser,
} from '#testHelpers'

async function getTabOrder(
  user: ReturnType<typeof setup>['user'],
  steps: number,
  shift = false,
) {
  const order: Array<string | null> = []
  for (let i = 0; i < steps; i++) {
    await user.tab({shift})
    order.push(getElementName(getDeepActiveElement()))
  }
  return order.join(' ')
}

// The expected sequences have been recorded per real `Tab` key presses
// in Chromium, Firefox and WebKit.
const fixtures: Record<string, {html: string, order: string, browserOnly?: boolean}> = {
  'shadow tree and slotted elements are inserted at the position of the host': {
    html: `
      <input id="a">
      <div id="h">
        <template shadowrootmode="open"><input id="s1"><slot></slot><input id="s2"></template>
        <input id="l1">
      </div>
      <input id="b">
    `,
    order: 'a s1 l1 s2 b',
  },
  'focusable shadow host precedes its shadow tree': {
    html: `
      <input id="a">
      <div id="h" tabindex="0"><template shadowrootmode="open"><input id="s1"></template></div>
      <input id="b">
    `,
    order: 'a h s1 b',
  },
  'negative tabindex on shadow host removes shadow tree and slotted elements': {
    html: `
      <input id="a">
      <div id="h" tabindex="-1">
        <template shadowrootmode="open"><input id="s1"><slot></slot></template>
        <input id="l1">
      </div>
      <input id="b">
    `,
    order: 'a b',
  },
  'positive tabindex on shadow host moves the shadow tree': {
    html: `
      <input id="a">
      <div id="h" tabindex="1">
        <template shadowrootmode="open"><input id="s1"><input id="s2" tabindex="5"></template>
      </div>
      <input id="b" tabindex="2">
      <input id="c">
    `,
    order: 'h s2 s1 b a c',
  },
  'tabindex is scoped to the shadow tree': {
    html: `
      <input id="a">
      <div id="h"><template shadowrootmode="open"><input id="s1"><input id="s2" tabindex="1"></template></div>
      <input id="b" tabindex="2">
      <input id="c">
    `,
    order: 'b a s2 s1 c',
  },
  'tabindex is scoped to the slot': {
    html: `
      <input id="a">
      <div id="h">
        <template shadowrootmode="open"><input id="s1"><slot></slot><input id="s2"></template>
        <input id="l1" tabindex="2">
        <input id="l2" tabindex="1">
        <input id="l3">
      </div>
      <input id="b">
    `,
    order: 'a s1 l2 l1 l3 s2 b',
  },
  'slot scope is nested in the scope of the shadow tree': {
    html: `
      <input id="a">
      <div id="h">
        <template shadowrootmode="open"><input id="s1" tabindex="3"><slot></slot></template>
        <input id="l1" tabindex="1">
      </div>
      <input id="b" tabindex="2">
    `,
    order: 'b a s1 l1',
  },
  'slotted elements follow the order of the slots': {
    html: `
      <input id="a">
      <div id="h">
        <template shadowrootmode="open"><slot name="two"></slot><input id="s1"><slot name="one"></slot></template>
        <input id="l1" slot="one">
        <input id="l2" slot="two">
      </div>
      <input id="b">
    `,
    order: 'a l2 s1 l1 b',
  },
  'skip elements that are not assigned to a slot': {
    html: `
      <input id="a">
      <div id="h">
        <template shadowrootmode="open"><input id="s1"></template>
        <input id="l1">
      </div>
      <input id="b">
    `,
    order: 'a s1 b',
  },
  'include fallback content of a slot': {
    html: `
      <input id="a">
      <div id="h"><template shadowrootmode="open"><slot><input id="f1"></slot><input id="s1"></template></div>
      <input id="b">
    `,
    order: 'a f1 s1 b',
  },
  'skip fallback content of a slot with assigned elements': {
    html: `
      <input id="a">
      <div id="h">
        <template shadowrootmode="open"><slot><input id="f1"></slot><input id="s1"></template>
        <input id="l1">
      </div>
      <input id="b">
    `,
    order: 'a l1 s1 b',
  },
  'nested shadow trees': {
    html: `
      <input id="a">
      <div id="h">
        <template shadowrootmode="open">
          <input id="s1">
          <div id="h2">
            <template shadowrootmode="open"><input id="n1"><slot></slot></template>
            <input id="nl">
          </div>
          <input id="s2">
        </template>
      </div>
      <input id="b">
    `,
    order: 'a s1 n1 nl s2 b',
  },
  'skip shadow tree of hidden host': {
    html: `
      <input id="a">
      <div id="h" style="display: none"><template shadowrootmode="open"><input id="s1"></template></div>
      <input id="b">
    `,
    order: 'a b',
  },
  'skip elements slotted into a hidden part of the shadow tree': {
    html: `
      <input id="a">
      <div id="h">
        <template shadowrootmode="open"><div style="display: none"><slot></slot></div><input id="s1"></template>
        <input id="l1">
      </div>
      <input id="b">
    `,
    order: 'a s1 b',
  },
  'custom element with tabindex': {
    html: `
      <input id="a">
      <custom-thing id="ce" tabindex="0">foo</custom-thing>
      <input id="b">
    `,
    order: 'a ce b',
  },
  'shadow host without tabindex delegating focus': {
    html: `
      <input id="a">
      <div id="h">
        <template shadowrootmode="open" shadowrootdelegatesfocus><input id="s1"><input id="s2"></template>
      </div>
      <input id="b">
    `,
    order: 'a s1 s2 b',
  },
  'slot with tabindex is no tab stop': {
    html: `
      <input id="a">
      <div id="h">
        <template shadowrootmode="open"><slot tabindex="0"></slot><input id="s1"></template>
        <input id="l1">
      </div>
      <input id="b">
    `,
    order: 'a l1 s1 b',
  },
  'shadow host with tabindex delegating focus is no tab stop': {
    html: `
      <input id="a">
      <div id="h" tabindex="0">
        <template shadowrootmode="open" shadowrootdelegatesfocus><input id="s1"><input id="s2"></template>
      </div>
      <input id="b">
    `,
    order: 'a s1 s2 b',
    browserOnly: true,
  },
}

cases(
  'tab order across shadow boundaries',
  async ({html, order, browserOnly}) => {
    if (browserOnly && isJsdomEnv()) {
      return
    }
    const steps = order.split(' ').length + 1

    const {user} = setup(html, {focus: false})
    expect(await getTabOrder(user, steps)).toBe(`${order} body`)

    expect(await getTabOrder(user, steps, true)).toBe(
      `${order.split(' ').reverse().join(' ')} body`,
    )
  },
  fixtures,
)

test('radio groups are scoped to the shadow tree', async () => {
  const {user} = setup(
    `
      <input id="a">
      <div id="h">
        <template shadowrootmode="open">
          <input type="radio" name="group" id="r1">
          <input type="radio" name="group" id="r2" checked>
          <input type="radio" name="group" id="r3">
        </template>
      </div>
      <input type="radio" name="group" id="lr1">
      <input type="radio" name="group" id="lr2">
      <input id="b">
    `,
    {focus: false},
  )

  // The checked radio in the shadow tree does not affect the group with the same name outside.
  expect(await getTabOrder(user, 5)).toBe('a r2 lr1 b body')
  expect(await getTabOrder(user, 5, true)).toBe('b lr2 r2 a body')
})

test('tab out of shadow tree whose host has negative tabindex', async () => {
  const {user} = setup(
    `
      <input id="a">
      <div id="h" tabindex="-1">
        <template shadowrootmode="open"><input id="s1"><input id="s2"></template>
      </div>
      <input id="b">
    `,
    {focus: false},
  )

  deepQuery('#s1').focus()
  expect(await getTabOrder(user, 2)).toBe('s2 b')

  deepQuery('#s2').focus()
  expect(await getTabOrder(user, 2, true)).toBe('s1 a')
})

test('tab from element slotted into shadow host with negative tabindex', async () => {
  const {user} = setup(
    `
      <input id="a">
      <div id="h" tabindex="-1">
        <template shadowrootmode="open"><input id="s1"><slot></slot></template>
        <input id="l1">
        <input id="l2">
      </div>
      <input id="b">
    `,
    {focus: false},
  )

  deepQuery('#l1').focus()
  expect(await getTabOrder(user, 2)).toBe('l2 b')
})

test('tab from nested shadow tree slotted into shadow host with negative tabindex', async () => {
  const {user} = setup(
    `
      <input id="a">
      <div id="h" tabindex="-1">
        <template shadowrootmode="open"><slot></slot></template>
        <div id="h2"><template shadowrootmode="open"><input id="n1"><input id="n2"></template></div>
      </div>
      <input id="b">
    `,
    {focus: false},
  )

  deepQuery('#n1').focus()
  expect(await getTabOrder(user, 2)).toBe('n2 b')
})

// Safari skips the shadow tree.
test('tab from shadow host with negative tabindex into its shadow tree', async () => {
  const {user} = setup(
    `
      <input id="a">
      <div id="h" tabindex="-1">
        <template shadowrootmode="open"><input id="s1"></template>
      </div>
      <input id="b">
    `,
    {focus: false},
  )

  deepQuery('#h').focus()
  expect(await getTabOrder(user, 2)).toBe('s1 b')

  deepQuery('#h').focus()
  expect(await getTabOrder(user, 1, true)).toBe('a')
})

test('tab from element with negative tabindex in shadow tree', async () => {
  const {user} = setup(
    `
      <input id="a">
      <div id="h">
        <template shadowrootmode="open"><input id="s1"><input id="s2" tabindex="-1"><input id="s3"></template>
      </div>
      <input id="b">
    `,
    {focus: false},
  )

  deepQuery('#s2').focus()
  expect(await getTabOrder(user, 2)).toBe('s3 b')

  deepQuery('#s2').focus()
  expect(await getTabOrder(user, 2, true)).toBe('s1 a')
})

test('select content of input in shadow tree when moving focus per tab', async () => {
  const {user} = setup(
    `<div id="h"><template shadowrootmode="open"><input id="s1" value="foo"></template></div>`,
    {focus: false},
  )

  await user.tab()

  const input = deepQuery<HTMLInputElement>('#s1')
  expect(getDeepActiveElement()).toBe(input)
  expect(input).toHaveProperty('selectionStart', 0)
  expect(input).toHaveProperty('selectionEnd', 3)
})

test('closed shadow trees are part of the sequence when they are known', async () => {
  const {user} = setup(
    `
      <input id="a">
      <div id="h"><template shadowrootmode="closed"><input id="s1"><input id="s2"></template></div>
      <input id="b">
    `,
    {focus: false},
  )

  // The shadow tree is opaque.
  expect(await getTabOrder(user, 3)).toBe('a b body')

  // The shadow tree is discovered when interacting with an element inside of it.
  await user.click(deepQuery('#s1'))
  expect(await getTabOrder(user, 3)).toBe('s2 b body')
  expect(await getTabOrder(user, 5)).toBe('a s1 s2 b body')
})

testInBrowser('tab into nested shadow host delegating focus', async () => {
  const {user} = setup(
    `
      <input id="a">
      <div id="h">
        <template shadowrootmode="open">
          <div id="h2" tabindex="0">
            <template shadowrootmode="open" shadowrootdelegatesfocus><button id="n1"></button></template>
          </div>
          <input id="s1">
        </template>
      </div>
    `,
    {focus: false},
  )

  expect(await getTabOrder(user, 4)).toBe('a n1 s1 body')
})
