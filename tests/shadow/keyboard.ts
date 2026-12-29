import {
  addEventListener,
  deepQuery,
  getDeepActiveElement,
  getElementName,
  setup,
  testInBrowser,
} from '#testHelpers'

test('type into focused element in shadow tree', async () => {
  const {user} = setup(
    `<div id="h"><template shadowrootmode="open"><input id="s1"><textarea id="s2"></textarea></template></div>`,
    {focus: false},
  )
  const input = deepQuery<HTMLInputElement>('#s1')
  const textarea = deepQuery<HTMLTextAreaElement>('#s2')

  input.focus()
  await user.keyboard('foo')
  expect(input).toHaveValue('foo')

  await user.keyboard('{Tab}bar{Enter}baz')
  expect(textarea).toHaveValue('bar\nbaz')
})

test('dispatch keyboard events on element in nested shadow tree', async () => {
  const {user} = setup(
    `
      <div id="h">
        <template shadowrootmode="open">
          <div id="h2"><template shadowrootmode="open"><input id="n1"></template></div>
        </template>
      </div>
    `,
    {focus: false},
  )
  const input = deepQuery<HTMLInputElement>('#n1')
  const onKeyDown = mocks.fn<(e: Event) => void>()
  addEventListener(document, 'keydown', onKeyDown)

  await user.click(input)
  await user.keyboard('a')

  expect(input).toHaveValue('a')
  expect(onKeyDown).toBeCalledTimes(1)
  // The event is retargeted for listeners outside of the shadow trees.
  expect(onKeyDown.mock.calls[0][0]).toHaveProperty('target', deepQuery('#h'))
})

test('clear input in shadow tree', async () => {
  const {user} = setup(
    `<div id="h"><template shadowrootmode="open"><input id="s1" value="foo"></template></div>`,
    {focus: false},
  )
  const input = deepQuery<HTMLInputElement>('#s1')

  await user.clear(input)

  expect(input).toHaveValue('')
  expect(getDeepActiveElement()).toBe(input)
})

test('trigger change event when input in shadow tree is blurred', async () => {
  const {user} = setup(
    `<div id="h"><template shadowrootmode="open"><input id="s1"></template></div><input id="b">`,
    {focus: false},
  )
  const input = deepQuery<HTMLInputElement>('#s1')
  const onChange = mocks.fn()
  addEventListener(input, 'change', onChange)

  await user.type(input, 'foo')
  expect(onChange).toBeCalledTimes(0)

  await user.tab()
  expect(getElementName(getDeepActiveElement())).toBe('b')
  expect(onChange).toBeCalledTimes(1)
})

test('walk through radio group in shadow tree', async () => {
  const {user} = setup(
    `
      <input type="radio" name="group" id="lr1">
      <div id="h">
        <template shadowrootmode="open">
          <input type="radio" name="group" id="r1">
          <input type="radio" name="group" id="r2">
          <form><input type="radio" name="group" id="fr1"></form>
        </template>
      </div>
      <input type="radio" name="group" id="lr2">
    `,
    {focus: false},
  )

  deepQuery('#r1').focus()
  await user.keyboard('{ArrowDown}')
  expect(getElementName(getDeepActiveElement())).toBe('r2')
  expect(deepQuery('#r2')).toBeChecked()

  await user.keyboard('{ArrowDown}')
  expect(getElementName(getDeepActiveElement())).toBe('r1')
  expect(deepQuery('#r1')).toBeChecked()

  await user.keyboard('{ArrowUp}')
  expect(getElementName(getDeepActiveElement())).toBe('r2')

  deepQuery('#lr1').focus()
  await user.keyboard('{ArrowRight}')
  expect(getElementName(getDeepActiveElement())).toBe('lr2')
  await user.keyboard('{ArrowRight}')
  expect(getElementName(getDeepActiveElement())).toBe('lr1')

  expect(deepQuery('#fr1')).not.toBeChecked()
  // The groups are independent of each other.
  expect(deepQuery('#r2')).toBeChecked()
  expect(deepQuery('#lr1')).toBeChecked()
})

test('do not walk through radio group of another form', async () => {
  const {user} = setup(
    `
      <form><input type="radio" name="group" id="a1"><input type="radio" name="group" id="a2"></form>
      <form><input type="radio" name="group" id="b1"></form>
      <input type="radio" name="group" id="c1">
    `,
    {focus: false},
  )

  deepQuery('#a2').focus()
  await user.keyboard('{ArrowDown}')
  expect(getElementName(getDeepActiveElement())).toBe('a1')

  deepQuery('#b1').focus()
  await user.keyboard('{ArrowDown}')
  expect(getElementName(getDeepActiveElement())).toBe('b1')
  expect(deepQuery('#b1')).not.toBeChecked()
})

test('do not throw when walking a detached radio', async () => {
  const {user} = setup(`<input type="radio" name="group" id="a">`)
  const radio = deepQuery<HTMLInputElement>('#a')
  addEventListener(radio, 'keydown', () => radio.remove())

  await user.keyboard('{ArrowDown}')

  expect(radio).not.toBeChecked()
})

test('submit form in shadow tree per Enter', async () => {
  const {user} = setup(
    `<div id="h"><template shadowrootmode="open"><form id="f"><input id="s1"><button id="btn"></button></form></template></div>`,
    {focus: false},
  )
  const onSubmit = mocks.fn((e: Event) => e.preventDefault())
  addEventListener(deepQuery('#f'), 'submit', onSubmit)

  await user.type(deepQuery('#s1'), '{Enter}')

  expect(onSubmit).toBeCalledTimes(1)
})

describe('clipboard', () => {
  test('copy from input in shadow tree', async () => {
    const {user} = setup(
      `<div id="h"><template shadowrootmode="open"><input id="s1" value="foo bar"></template></div>`,
      {focus: false},
    )
    const input = deepQuery<HTMLInputElement>('#s1')
    const onCopy = mocks.fn<(e: Event) => void>()
    addEventListener(input, 'copy', onCopy)
    input.focus()
    input.setSelectionRange(4, 7)

    const dt = await user.copy()

    expect(dt?.getData('text')).toBe('bar')
    expect(onCopy).toBeCalledTimes(1)
    expect(input).toHaveValue('foo bar')
  })

  test('cut from input in shadow tree', async () => {
    const {user} = setup(
      `<div id="h"><template shadowrootmode="open"><input id="s1" value="foo bar"></template></div>`,
      {focus: false},
    )
    const input = deepQuery<HTMLInputElement>('#s1')
    input.focus()
    input.setSelectionRange(3, 7)

    const dt = await user.cut()

    expect(dt?.getData('text')).toBe(' bar')
    expect(input).toHaveValue('foo')
  })

  test('paste into input in shadow tree', async () => {
    const {user} = setup(
      `<div id="h"><template shadowrootmode="open"><input id="s1" value="foo"></template></div>`,
      {focus: false},
    )
    const input = deepQuery<HTMLInputElement>('#s1')
    const onPaste = mocks.fn<(e: Event) => void>()
    addEventListener(input, 'paste', onPaste)
    input.focus()
    input.setSelectionRange(3, 3)

    await user.paste('bar')

    expect(onPaste).toBeCalledTimes(1)
    expect(input).toHaveValue('foobar')
  })

  testInBrowser('copy text selected in shadow tree', async () => {
    const {user} = setup(
      `<div id="h"><template shadowrootmode="open"><p id="p">foo bar</p></template></div>`,
      {focus: false},
    )
    const text = deepQuery('#p').firstChild as Text
    document.getSelection()?.setBaseAndExtent(text, 4, text, 7)

    const dt = await user.copy()

    expect(dt?.getData('text')).toBe('bar')
  })
})

describe('contenteditable in shadow tree', () => {
  const html = `<div id="h"><template shadowrootmode="open"><div id="ce" contenteditable>foo</div></template></div>`

  testInBrowser('type', async () => {
    const {user} = setup(html, {focus: false})
    const ce = deepQuery('#ce')

    await user.type(ce, ' bar')

    expect(ce).toHaveTextContent('foo bar')
    expect(getDeepActiveElement()).toBe(ce)
  })

  testInBrowser('type at cursor position', async () => {
    const {user} = setup(html, {focus: false})
    const ce = deepQuery('#ce')

    await user.pointer({keys: '[MouseLeft]', target: ce, offset: 1})
    await user.keyboard('X')
    await user.keyboard('Y')

    expect(ce).toHaveTextContent('fXYoo')
  })

  testInBrowser('move cursor and delete', async () => {
    const {user} = setup(html, {focus: false})
    const ce = deepQuery('#ce')

    await user.click(ce)
    await user.keyboard('{ArrowLeft}{Backspace}')
    expect(ce).toHaveTextContent('fo')

    await user.keyboard('{ArrowLeft}{Delete}X')
    expect(ce).toHaveTextContent('Xo')
  })

  testInBrowser('replace selection', async () => {
    const {user} = setup(html, {focus: false})
    const ce = deepQuery('#ce')

    await user.click(ce)
    await user.keyboard('{Control>}a{/Control}bar')

    expect(ce).toHaveTextContent('bar')
  })

  testInBrowser('clear', async () => {
    const {user} = setup(html, {focus: false})
    const ce = deepQuery('#ce')

    await user.clear(ce)

    expect(ce).toHaveTextContent('')
  })

  testInBrowser('paste', async () => {
    const {user} = setup(html, {focus: false})
    const ce = deepQuery('#ce')

    await user.click(ce)
    await user.paste(' bar')

    expect(ce).toHaveTextContent('foo bar')
  })
})
