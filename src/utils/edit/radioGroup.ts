type RadioInput = HTMLInputElement & {type: 'radio'}

/**
 * Determine if two radio buttons belong to the same radio button group.
 *
 * Radio buttons are grouped per name, form owner and tree.
 * A radio button in a shadow tree is never grouped with those outside of that shadow tree.
 *
 * @see https://html.spec.whatwg.org/multipage/input.html#radio-button-group
 */
export function isSameRadioGroup(a: HTMLInputElement, b: HTMLInputElement) {
  return (
    a.name === b.name && a.form === b.form && a.getRootNode() === b.getRootNode()
  )
}

/**
 * Get the radio buttons of a radio button group in tree order.
 */
export function getRadioGroup(el: RadioInput): RadioInput[] {
  // Compare names directly instead of building a selector:
  // `CSS.escape` is not available in every environment (e.g. jsdom before v30).
  return Array.from(
    (el.getRootNode() as ParentNode).querySelectorAll<RadioInput>(
      'input[type="radio"]',
    ),
  ).filter(e => e.name === el.name && e.form === el.form)
}
