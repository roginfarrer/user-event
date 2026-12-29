import {isSameRadioGroup} from '../edit/radioGroup'
import {isDisabled} from '../misc/isDisabled'
import {isElementType} from '../misc/isElementType'
import {isVisible} from '../misc/isVisible'
import {
  delegatesFocus,
  getShadowRoot,
  isShadowIncludingDescendant,
  isSlotElement,
} from '../misc/shadow'
import {isFocusable} from './isFocusable'

export function getTabDestination(activeElement: Element, shift: boolean) {
  const document = activeElement.ownerDocument
  const enabledElements = getTabSequence(document, activeElement)

  const checkedRadios: HTMLInputElement[] = []
  let prunedElements = [document.body]
  const activeRadio = isElementType(activeElement, 'input', {type: 'radio'})
    ? activeElement
    : undefined
  enabledElements.forEach(currentElement => {
    const el = currentElement as HTMLInputElement

    // `document.body` is the start and the end of the sequence
    if (el === document.body) {
      return
    }

    // For radio groups keep only the active radio
    // If there is no active radio, keep only the checked radio
    // If there is no checked radio, treat like everything else
    if (isElementType(el, 'input', {type: 'radio'}) && el.name) {
      // If the active element is part of the group, add only that
      if (el === activeElement) {
        prunedElements.push(el)
        return
      } else if (activeRadio && isSameRadioGroup(el, activeRadio)) {
        return
      }

      // If we stumble upon a checked radio, remove the others
      if (el.checked) {
        prunedElements = prunedElements.filter(
          e =>
            !(
              isElementType(e, 'input', {type: 'radio'}) &&
              isSameRadioGroup(e, el)
            ),
        )
        prunedElements.push(el)
        checkedRadios.push(el)
        return
      }

      // If we already found the checked one, skip
      if (checkedRadios.some(checked => isSameRadioGroup(checked, el))) {
        return
      }
    }

    prunedElements.push(el)
  })

  for (let index = prunedElements.findIndex(el => el === activeElement); ;) {
    index += shift ? -1 : 1

    // loop at overflow
    if (index === prunedElements.length) {
      index = 0
    } else if (index < 0) {
      index = prunedElements.length - 1
    }

    if (
      prunedElements[index] === activeElement ||
      prunedElements[index] === document.body ||
      isVisible(prunedElements[index])
    ) {
      return prunedElements[index]
    }
  }
}

/**
 * A focus navigation scope owner.
 *
 * The elements in the document are not ordered per `tabindex` as a whole.
 * Every shadow tree and every slot is a scope of its own,
 * that is ordered per `tabindex` and then is inserted into the parent scope
 * at the position of the shadow host or slot.
 *
 * @see https://html.spec.whatwg.org/multipage/interaction.html#focus-navigation-scope-owner
 */
type FocusNavigationScope = Document | ShadowRoot | HTMLSlotElement

interface TabSequenceItem {
  element: Element
  tabIndex: number
  /** The element itself is a tab stop */
  isTabStop: boolean
  /** The element owns a scope that is inserted after the element */
  scope?: FocusNavigationScope
}

/**
 * Get the elements that can be reached per sequential focus navigation
 * in the order the user moves through them.
 *
 * The active element is always part of the sequence.
 */
function getTabSequence(
  scope: FocusNavigationScope,
  activeElement: Element,
): Element[] {
  const items: TabSequenceItem[] = []
  getScopeChildren(scope).forEach(el => collect(el))

  // tabindex has no effect if the active element has negative tabindex
  if (!items.some(i => i.element === activeElement && i.tabIndex < 0)) {
    // `Array.prototype.sort()` is not stable in older environments
    items
      .map((item, index) => ({item, index}))
      .sort((a, b) => compareTabIndex(a.item, b.item) || a.index - b.index)
      .forEach(({item}, index) => {
        items[index] = item
      })
  }

  const sequence: Element[] = []
  items.forEach(item => {
    if (item.isTabStop) {
      sequence.push(item.element)
    }
    if (item.scope) {
      sequence.push(...getTabSequence(item.scope, activeElement))
    }
  })

  return sequence

  function collect(element: Element) {
    const shadowRoot = getShadowRoot(element)
    const tabIndex = getTabIndex(element)

    const item: TabSequenceItem = {
      element,
      tabIndex,
      isTabStop: element === activeElement || isTabbable(element, tabIndex),
    }

    if (shadowRoot) {
      // A negative tabindex on the shadow host removes its shadow tree
      // and the elements slotted into it from the sequence,
      // unless the focus already is on the host, in its shadow tree or in its light tree.
      if (
        tabIndex >= 0 ||
        isShadowIncludingDescendant(activeElement, element)
      ) {
        item.scope = shadowRoot
      }
    } else if (isSlotElement(element)) {
      item.scope = element
    }

    if (item.isTabStop || item.scope) {
      items.push(item)
    }

    // The children of a shadow host are either assigned to a slot or they are not rendered.
    // The children of a slot belong to the scope of the slot.
    if (!shadowRoot && !isSlotElement(element)) {
      Array.from(element.children).forEach(el => collect(el))
    }
  }
}

function isTabbable(element: Element, tabIndex: number) {
  if (
    !isFocusable(element) ||
    // A shadow host that delegates focus is not focusable itself
    delegatesFocus(element) ||
    // A slot is not rendered. Its tabindex only orders the slot in its scope.
    isSlotElement(element)
  ) {
    return false
  }
  return !(tabIndex < 0 || isDisabled(element))
}

function getScopeChildren(scope: FocusNavigationScope): Element[] {
  if ('assignedElements' in scope) {
    const assigned = scope.assignedElements()
    // The children of a slot are the fallback if no element is assigned.
    return assigned.length ? assigned : Array.from(scope.children)
  }
  return Array.from(scope.children)
}

function getTabIndex(element: Element) {
  const tabIndex = Number(element.getAttribute('tabindex'))
  return Number.isNaN(tabIndex) ? 0 : tabIndex
}

function compareTabIndex(a: TabSequenceItem, b: TabSequenceItem) {
  // A scope whose owner has negative tabindex is only included if it contains the active element.
  // In that case the scope is ordered like the owner had no tabindex.
  const i = Math.max(a.tabIndex, 0)
  const j = Math.max(b.tabIndex, 0)
  if (i === j) {
    return 0
  } else if (i === 0) {
    return 1
  } else if (j === 0) {
    return -1
  }
  return i - j
}
