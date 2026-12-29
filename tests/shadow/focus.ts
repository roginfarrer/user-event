import cases from 'jest-in-case'
import {
  addEventListener,
  deepQuery,
  getDeepActiveElement,
  getElementName,
  isJsdomEnv,
  setup,
  testInBrowser,
} from '#testHelpers'

// The expected focus targets have been recorded per real clicks
// in Chromium, Firefox and WebKit.
cases(
  'move focus per pointer to the closest focusable element in the flat tree',
  async ({
    html,
    target = '#t',
    focus,
    browserOnly,
  }: {
    html: string
    target?: string
    focus: string
    browserOnly?: boolean
  }) => {
    if (browserOnly && isJsdomEnv()) {
      return
    }
    const {user} = setup(html, {focus: false})

    await user.pointer({keys: '[MouseLeft>]', target: deepQuery(target)})

    expect(getElementName(getDeepActiveElement())).toBe(focus)
  },
  {
    'focusable element in shadow tree': {
      html: `<div id="h"><template shadowrootmode="open"><input id="t"></template></div>`,
      focus: 't',
    },
    'descendant of focusable element in shadow tree': {
      html: `<div id="h"><template shadowrootmode="open"><button id="btn"><span id="t">foo</span></button></template></div>`,
      focus: 'btn',
    },
    'focusable shadow host': {
      html: `<div id="h" tabindex="0"><template shadowrootmode="open"><span id="t">foo</span></template></div>`,
      focus: 'h',
    },
    'focusable ancestor of shadow host': {
      html: `<div id="anc" tabindex="0"><div id="h"><template shadowrootmode="open"><span id="t">foo</span></template></div></div>`,
      focus: 'anc',
    },
    'slotted element in focusable element of shadow tree': {
      html: `<div id="h"><template shadowrootmode="open"><button id="btn"><slot></slot></button></template><span id="t">foo</span></div>`,
      focus: 'btn',
    },
    'focusable element in shadow tree precedes focusable shadow host': {
      html: `<div id="h" tabindex="0"><template shadowrootmode="open"><div id="inner" tabindex="0"><slot></slot></div></template><span id="t">foo</span></div>`,
      focus: 'inner',
    },
    'nested shadow trees': {
      html: `<div id="h" tabindex="0"><template shadowrootmode="open"><div id="h2"><template shadowrootmode="open"><span id="t">foo</span></template></div></template></div>`,
      focus: 'h',
    },
    'custom element with tabindex': {
      html: `<custom-thing id="ce" tabindex="0"><span id="t">foo</span></custom-thing>`,
      focus: 'ce',
    },
    'custom element without tabindex': {
      html: `<custom-thing id="ce"><span id="t">foo</span></custom-thing>`,
      focus: 'body',
    },
    'no focusable element': {
      html: `<div id="h"><template shadowrootmode="open"><span id="t">foo</span></template></div>`,
      focus: 'body',
    },
    'delegate focus to first focusable element': {
      html: `<div id="h"><template shadowrootmode="open" shadowrootdelegatesfocus><span id="t">foo</span><input id="s1"><input id="s2"></template></div>`,
      focus: 's1',
      browserOnly: true,
    },
    'focusable element in shadow tree delegating focus': {
      html: `<div id="h"><template shadowrootmode="open" shadowrootdelegatesfocus><input id="s1"><input id="t"></template></div>`,
      focus: 't',
      browserOnly: true,
    },
    'shadow host with tabindex delegating focus': {
      html: `<div id="h" tabindex="0"><template shadowrootmode="open" shadowrootdelegatesfocus><span id="t">foo</span><input id="s1"></template></div>`,
      focus: 's1',
      browserOnly: true,
    },
    'delegate focus to element with negative tabindex': {
      html: `<div id="h"><template shadowrootmode="open" shadowrootdelegatesfocus><span id="t">foo</span><input id="s1" tabindex="-1"><input id="s2"></template></div>`,
      focus: 's1',
      browserOnly: true,
    },
    'delegate focus to element with autofocus': {
      html: `<div id="h"><template shadowrootmode="open" shadowrootdelegatesfocus><span id="t">foo</span><input id="s1"><input id="s2" autofocus></template></div>`,
      focus: 's2',
      browserOnly: true,
    },
    'skip disabled and hidden elements when delegating focus': {
      html: `<div id="h"><template shadowrootmode="open" shadowrootdelegatesfocus><span id="t">foo</span><input id="s1" disabled><input id="s2" style="display: none"><input id="s3"></template></div>`,
      focus: 's3',
      browserOnly: true,
    },
    'slotted element in shadow tree delegating focus': {
      html: `<div id="h"><template shadowrootmode="open" shadowrootdelegatesfocus><slot></slot><input id="s1"></template><span id="t">foo</span></div>`,
      focus: 's1',
      browserOnly: true,
    },
    'do not delegate focus to slotted elements': {
      html: `<div id="h"><template shadowrootmode="open" shadowrootdelegatesfocus><span id="t">foo</span><slot></slot><input id="s1"></template><input id="l1"></div>`,
      focus: 's1',
      browserOnly: true,
    },
    'focusable slotted element in shadow tree delegating focus': {
      html: `<div id="h"><template shadowrootmode="open" shadowrootdelegatesfocus><input id="s1"><slot></slot></template><button id="t">foo</button></div>`,
      focus: 't',
      browserOnly: true,
    },
    'delegate focus through nested shadow host': {
      html: `<div id="h"><template shadowrootmode="open" shadowrootdelegatesfocus><span id="t">foo</span><div id="h2"><template shadowrootmode="open" shadowrootdelegatesfocus><input id="n1"></template></div><input id="s1"></template></div>`,
      focus: 'n1',
      browserOnly: true,
    },
    'do not delegate focus into nested shadow tree that does not delegate': {
      html: `<div id="h"><template shadowrootmode="open" shadowrootdelegatesfocus><span id="t">foo</span><div id="h2"><template shadowrootmode="open"><input id="n1"></template></div><input id="s1"></template></div>`,
      focus: 's1',
      browserOnly: true,
    },
    // Firefox falls back to the focusable ancestor.
    'shadow host delegating focus without focusable element': {
      html: `<div id="anc" tabindex="0"><div id="h"><template shadowrootmode="open" shadowrootdelegatesfocus><span id="t">foo</span></template></div></div>`,
      focus: 'body',
      browserOnly: true,
    },
  },
)

testInBrowser('retain focus inside of shadow tree delegating focus', async () => {
  const {user} = setup(
    `<div id="h"><template shadowrootmode="open" shadowrootdelegatesfocus><span id="t">foo</span><input id="s1"><input id="s2"></template></div>`,
    {focus: false},
  )
  deepQuery('#s2').focus()

  await user.click(deepQuery('#t'))

  expect(getElementName(getDeepActiveElement())).toBe('s2')
})

testInBrowser('blur when shadow host delegating focus has no focusable element', async () => {
  const {user} = setup(
    `<input id="a"><div id="h"><template shadowrootmode="open" shadowrootdelegatesfocus><span id="t">foo</span></template></div>`,
  )
  expect(getElementName(getDeepActiveElement())).toBe('a')

  await user.click(deepQuery('#t'))

  expect(getElementName(getDeepActiveElement())).toBe('body')
})

test('blur element in shadow tree when clicking outside', async () => {
  const {user} = setup(
    `<div id="h"><template shadowrootmode="open"><input id="s1"></template></div><span id="t">foo</span>`,
    {focus: false},
  )
  const input = deepQuery('#s1')
  const onBlur = mocks.fn()
  addEventListener(input, 'blur', onBlur)

  await user.click(input)
  expect(getDeepActiveElement()).toBe(input)

  await user.click(deepQuery('#t'))
  expect(getDeepActiveElement()).toBe(document.body)
  expect(onBlur).toBeCalledTimes(1)
})

test('move focus between elements of the same shadow tree', async () => {
  const {user} = setup(
    `<div id="h"><template shadowrootmode="open"><input id="s1"><input id="s2"></template></div>`,
    {focus: false},
  )
  const events: string[] = []
  for (const sel of ['#s1', '#s2']) {
    for (const type of ['focus', 'blur']) {
      addEventListener(deepQuery(sel), type, () => events.push(`${type}:${sel}`))
    }
  }

  await user.click(deepQuery('#s1'))
  await user.click(deepQuery('#s2'))

  expect(events).toEqual(['focus:#s1', 'blur:#s1', 'focus:#s2'])
  expect(deepQuery('#h')).toHaveFocus()
})

describe('closed shadow tree', () => {
  test('type into input', async () => {
    const {user} = setup(
      `<div id="h"><template shadowrootmode="closed"><input id="s1"><input id="s2"></template></div>`,
      {focus: false},
    )
    const input = deepQuery<HTMLInputElement>('#s1')
    const onChange = mocks.fn()
    addEventListener(input, 'change', onChange)

    await user.type(input, 'foo')
    expect(input).toHaveValue('foo')

    // The shadow tree is known after the first interaction.
    await user.keyboard('bar')
    expect(input).toHaveValue('foobar')

    expect(onChange).toBeCalledTimes(0)
    await user.click(deepQuery('#s2'))
    expect(onChange).toBeCalledTimes(1)
  })

  test('type into focused input without click', async () => {
    const {user} = setup(
      `<div id="h"><template shadowrootmode="closed"><input id="s1"></template></div>`,
      {focus: false},
    )
    const input = deepQuery<HTMLInputElement>('#s1')
    input.focus()

    await user.type(input, 'foo', {skipClick: true})

    expect(input).toHaveValue('foo')
  })

  test('clear input', async () => {
    const {user} = setup(
      `<div id="h"><template shadowrootmode="closed"><input id="s1" value="foo"></template></div>`,
      {focus: false},
    )
    const input = deepQuery<HTMLInputElement>('#s1')

    await user.clear(input)

    expect(input).toHaveValue('')
  })

  test('move focus to shadow host', async () => {
    const {user} = setup(
      `<div id="h" tabindex="0"><template shadowrootmode="closed"><span id="t">foo</span></template></div>`,
      {focus: false},
    )

    await user.click(deepQuery('#t'))

    expect(deepQuery('#h')).toHaveFocus()
  })

  test('slotted element in focusable element', async () => {
    const {user} = setup(
      `<div id="h"><template shadowrootmode="closed"><button id="btn"><slot></slot></button></template><span id="t">foo</span></div>`,
      {focus: false},
    )

    // The slot assignment in a closed shadow tree is not exposed.
    await user.click(deepQuery('#t'))
    expect(getElementName(getDeepActiveElement())).toBe('body')

    // The shadow tree is known after interacting with an element inside of it.
    await user.hover(deepQuery('#btn'))

    await user.click(deepQuery('#t'))
    expect(getElementName(getDeepActiveElement())).toBe('btn')
  })
})
