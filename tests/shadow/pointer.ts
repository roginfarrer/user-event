import {
  addEventListener,
  deepQuery,
  getDeepActiveElement,
  getElementName,
  setup,
  testInBrowser,
} from '#testHelpers'

function logEvents(selectors: string[], types: string[]) {
  const log: string[] = []
  for (const selector of selectors) {
    const el = deepQuery(selector)
    for (const type of types) {
      addEventListener(el, type, e => {
        // only log the events that are dispatched on the element itself
        if (e.composedPath()[0] === el) {
          log.push(`${type}@${selector}`)
        }
      })
    }
  }
  return {
    getLog: () => log.splice(0).join(' '),
  }
}

// The elements that are entered and left have been recorded per real pointer movement
// in Chromium, Firefox and WebKit.
// Note that browsers dispatch the enter events on the ancestors first.
// The reversed order here is independent of shadow trees.
test('dispatch enter and leave events along the flat tree', async () => {
  const {user} = setup(
    `
      <div id="o">outside</div>
      <div id="h">
        <template shadowrootmode="open"><div id="w"><span id="t">shadow</span><slot></slot></div></template>
        <span id="l">light</span>
      </div>
    `,
    {focus: false},
  )
  const {getLog} = logEvents(
    ['#o', '#h', '#w', '#t', '#l'],
    ['mouseenter', 'mouseleave', 'pointerenter', 'pointerleave'],
  )

  await user.hover(deepQuery('#o'))
  expect(getLog()).toBe('pointerenter@#o mouseenter@#o')

  // into the shadow tree
  await user.hover(deepQuery('#t'))
  expect(getLog()).toBe(
    [
      'pointerleave@#o',
      'mouseleave@#o',
      'pointerenter@#t',
      'pointerenter@#w',
      'pointerenter@#h',
      'mouseenter@#t',
      'mouseenter@#w',
      'mouseenter@#h',
    ].join(' '),
  )

  // from the shadow tree to a slotted element
  await user.hover(deepQuery('#l'))
  expect(getLog()).toBe(
    'pointerleave@#t mouseleave@#t pointerenter@#l mouseenter@#l',
  )

  // out of the shadow tree
  await user.hover(deepQuery('#o'))
  expect(getLog()).toBe(
    [
      'pointerleave@#l',
      'pointerleave@#w',
      'pointerleave@#h',
      'mouseleave@#l',
      'mouseleave@#w',
      'mouseleave@#h',
      'pointerenter@#o',
      'mouseenter@#o',
    ].join(' '),
  )
})

test('click on common ancestor in the flat tree', async () => {
  const {user} = setup(
    `
      <div id="h">
        <template shadowrootmode="open"><div id="w"><span id="t">shadow</span><slot></slot></div></template>
        <span id="l">light</span>
      </div>
    `,
    {focus: false},
  )
  const {getLog} = logEvents(['#h', '#w', '#t', '#l'], ['click'])

  await user.pointer([
    {keys: '[MouseLeft>]', target: deepQuery('#t')},
    {keys: '[/MouseLeft]', target: deepQuery('#l')},
  ])

  expect(getLog()).toBe('click@#w')
})

test('assert pointer events on the flat tree', async () => {
  const {user} = setup(
    `
      <div id="h">
        <template shadowrootmode="open"><div id="w" style="pointer-events: none"><slot></slot></div><span id="t">shadow</span></template>
        <button id="l">light</button>
      </div>
    `,
    {focus: false},
  )

  await expect(user.click(deepQuery('#l'))).rejects.toThrowError(
    /pointer-events: none/,
  )
  await expect(user.click(deepQuery('#t'))).resolves.toBe(undefined)
})

test('inherit `pointer-events` from shadow host', async () => {
  const {user} = setup(
    `<div id="h" style="pointer-events: none"><template shadowrootmode="open"><button id="t">shadow</button></template></div>`,
    {focus: false},
  )

  await expect(user.click(deepQuery('#t'))).rejects.toThrowError(
    /pointer-events: none/,
  )
})

describe('label', () => {
  // This behavior has been verified per real clicks in Chromium, Firefox and WebKit.
  test('click element slotted into label in shadow tree', async () => {
    const {user} = setup(
      `
        <div id="h">
          <template shadowrootmode="open"><label id="label"><slot></slot><input type="checkbox" id="cb"></label></template>
          <span id="t">light</span>
        </div>
      `,
      {focus: false},
    )
    const checkbox = deepQuery<HTMLInputElement>('#cb')
    const onClick = mocks.fn()
    addEventListener(checkbox, 'click', onClick)

    await user.click(deepQuery('#t'))

    expect(onClick).toBeCalledTimes(1)
    expect(checkbox).toBeChecked()
    expect(getDeepActiveElement()).toBe(checkbox)
  })

  test('click label for element in the same shadow tree', async () => {
    const {user} = setup(
      `
        <div id="h">
          <template shadowrootmode="open">
            <label id="label" for="cb"><span id="t">label</span></label>
            <input type="checkbox" id="cb">
          </template>
        </div>
      `,
      {focus: false},
    )

    await user.click(deepQuery('#t'))

    expect(deepQuery('#cb')).toBeChecked()
    expect(getElementName(getDeepActiveElement())).toBe('cb')
  })

  test('click element in shadow tree inside of label', async () => {
    const {user} = setup(
      `
        <label id="label">
          <div id="h"><template shadowrootmode="open"><span id="t">shadow</span></template></div>
          <input type="checkbox" id="cb">
        </label>
      `,
      {focus: false},
    )

    await user.click(deepQuery('#t'))

    expect(deepQuery('#cb')).toBeChecked()
  })

  test('label does not reach into shadow tree', async () => {
    const {user} = setup(
      `
        <label id="label" for="cb">label</label>
        <label id="wrapping">wrapping <div id="h"><template shadowrootmode="open"><input type="checkbox" id="cb"></template></div></label>
      `,
      {focus: false},
    )

    await user.click(deepQuery('#label'))
    await user.click(deepQuery('#wrapping'))

    expect(deepQuery('#cb')).not.toBeChecked()
    expect(getDeepActiveElement()).toBe(document.body)
  })

  testInBrowser('click in shadow tree of labeled control', async () => {
    if (!customElements.get('labeled-control')) {
      customElements.define(
        'labeled-control',
        class extends HTMLElement {
          static formAssociated = true
          constructor() {
            super()
            this.attachShadow({mode: 'open'}).innerHTML = `<span id="t">shadow</span>`
          }
        },
      )
    }
    const {user} = setup(
      `<label id="label">label <labeled-control id="control" tabindex="0"></labeled-control></label>`,
      {focus: false},
    )
    const control = deepQuery('#control')
    expect(deepQuery<HTMLLabelElement>('#label').control).toBe(control)
    const onClick = mocks.fn()
    addEventListener(control, 'click', onClick)

    // The click inside of the control is not forwarded to the control again.
    await user.click(deepQuery('#t'))

    expect(onClick).toBeCalledTimes(1)
    expect(control).toHaveFocus()
  })

  testInBrowser('click label of control delegating focus', async () => {
    if (!customElements.get('delegating-control')) {
      customElements.define(
        'delegating-control',
        class extends HTMLElement {
          static formAssociated = true
          constructor() {
            super()
            this.attachShadow({mode: 'open', delegatesFocus: true}).innerHTML = `<input id="inner">`
          }
        },
      )
    }
    const {user} = setup(
      `<label id="label"><span id="t">label</span> <delegating-control id="control"></delegating-control></label>`,
      {focus: false},
    )
    const control = deepQuery('#control')
    const onClick = mocks.fn()
    addEventListener(control, 'click', onClick)

    await user.click(deepQuery('#t'))

    expect(onClick).toBeCalledTimes(1)
    expect(getDeepActiveElement()).toBe(deepQuery('#inner'))
  })

  test('upload file per label in shadow tree', async () => {
    const {user} = setup(
      `
        <div id="h">
          <template shadowrootmode="open">
            <label id="label" for="file">upload</label>
            <input type="file" id="file">
          </template>
        </div>
      `,
      {focus: false},
    )
    const file = new File(['foo'], 'foo.txt', {type: 'text/plain'})
    const input = deepQuery<HTMLInputElement>('#file')

    await user.upload(deepQuery('#label'), file)

    expect(input.files).toHaveLength(1)
    expect(input.files?.[0]).toBe(file)
  })
})

describe('select options', () => {
  test('select option of select in shadow tree', async () => {
    const {user} = setup(
      `
        <div id="h">
          <template shadowrootmode="open">
            <select id="select"><option value="a">A</option><option value="b">B</option></select>
          </template>
        </div>
      `,
      {focus: false},
    )
    const select = deepQuery<HTMLSelectElement>('#select')

    await user.selectOptions(select, 'b')

    expect(select).toHaveValue('b')
    expect(getDeepActiveElement()).toBe(select)
  })

  test('select option in shadow tree of listbox', async () => {
    const {user} = setup(
      `
        <div id="h" role="listbox">
          <template shadowrootmode="open">
            <div role="option" id="a" aria-selected="false">A</div>
            <div role="option" id="b" aria-selected="false">B</div>
          </template>
        </div>
      `,
      {focus: false},
    )
    const option = deepQuery('#b')
    addEventListener(option, 'click', () =>
      option.setAttribute('aria-selected', 'true'),
    )

    await user.selectOptions(deepQuery('#h'), 'B')

    expect(option).toHaveAttribute('aria-selected', 'true')
  })

  test('select slotted option of listbox', async () => {
    const {user} = setup(
      `
        <div id="h" role="listbox">
          <template shadowrootmode="open"><slot></slot></template>
          <div role="option" id="a" aria-selected="false">A</div>
          <div role="option" id="b" aria-selected="false">B</div>
        </div>
      `,
      {focus: false},
    )
    const option = deepQuery('#b')
    addEventListener(option, 'click', () =>
      option.setAttribute('aria-selected', 'true'),
    )

    await user.selectOptions(deepQuery('#h'), option)

    expect(option).toHaveAttribute('aria-selected', 'true')
  })
})

describe('text selection', () => {
  testInBrowser('select text in shadow tree per double click', async () => {
    const {user} = setup(
      `<div id="h"><template shadowrootmode="open"><p id="p">foo bar baz</p></template></div>`,
      {focus: false},
    )

    await user.pointer({
      keys: '[MouseLeft][MouseLeft]',
      target: deepQuery('#p'),
      offset: 5,
    })

    expect(String(document.getSelection())).toBe('bar')
  })

  testInBrowser('select text in shadow tree per dragging the pointer', async () => {
    const {user} = setup(
      `<div id="h"><template shadowrootmode="open"><p id="p">foo bar baz</p></template></div>`,
      {focus: false},
    )

    await user.pointer([
      {keys: '[MouseLeft>]', target: deepQuery('#p'), offset: 4},
      {offset: 9},
      {keys: '[/MouseLeft]'},
    ])

    expect(String(document.getSelection())).toBe('bar b')
  })

  test('drag pointer across shadow boundary', async () => {
    const {user} = setup(
      `<p id="o">outside</p><div id="h"><template shadowrootmode="open"><p id="p">foo bar baz</p></template></div>`,
      {focus: false},
    )

    await expect(
      user.pointer([
        {keys: '[MouseLeft>]', target: deepQuery('#p'), offset: 4},
        {target: deepQuery('#o'), offset: 2},
        {keys: '[/MouseLeft]'},
      ]),
    ).resolves.toBe(undefined)
  })

  test('select content of input in shadow tree per pointer', async () => {
    const {user} = setup(
      `<div id="h"><template shadowrootmode="open"><input id="s1" value="foo bar baz"></template></div>`,
      {focus: false},
    )
    const input = deepQuery<HTMLInputElement>('#s1')

    await user.pointer({keys: '[MouseLeft][MouseLeft]', target: input, offset: 5})

    expect(input).toHaveProperty('selectionStart', 4)
    expect(input).toHaveProperty('selectionEnd', 7)
  })
})
