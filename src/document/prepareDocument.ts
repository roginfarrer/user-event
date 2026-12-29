import {dispatchDOMEvent} from '../event'
import {getActiveElement, isElementType, onClosedShadowRoot} from '../utils'
import {
  prepareRangeTextInterceptor,
  prepareSelectionInterceptor,
  prepareValueInterceptor,
} from './interceptor'
import {clearInitialValue, getInitialValue} from './UI'

const isPrepared = Symbol('Node prepared with document state workarounds')

declare global {
  interface Node {
    [isPrepared]?: typeof isPrepared
  }
}

export function prepareDocument(document: Document) {
  prepareTree(document)
}

// The events in a closed shadow tree are retargeted to the shadow host,
// so that the listeners on the document can not prepare the elements in that tree.
// We prepare these trees when we learn about them.
onClosedShadowRoot(shadowRoot => prepareTree(shadowRoot))

function prepareTree(root: Document | ShadowRoot) {
  if (root[isPrepared]) {
    return
  }

  root.addEventListener(
    'focus',
    e => {
      // Focus on elements in a shadow tree is retargeted to the shadow host.
      const el = (e.composedPath()[0] ?? e.target) as Element

      prepareElement(el)
    },
    {
      capture: true,
      passive: true,
    },
  )

  // Our test environment defaults to `document.body` as `activeElement`.
  // In other environments this might be `null` when preparing.
  const activeElement = getActiveElement(root)
  // istanbul ignore else
  if (activeElement) {
    prepareElement(activeElement)
  }

  root.addEventListener(
    'blur',
    e => {
      const el = (e.composedPath()[0] ?? e.target) as HTMLInputElement
      const initialValue = getInitialValue(el)
      if (initialValue !== undefined) {
        if (el.value !== initialValue) {
          dispatchDOMEvent(el, 'change')
        }
        clearInitialValue(el)
      }
    },
    {
      capture: true,
      passive: true,
    },
  )

  root[isPrepared] = isPrepared
}

function prepareElement(el: Element) {
  if (el[isPrepared]) {
    return
  }

  if (isElementType(el, ['input', 'textarea'])) {
    prepareValueInterceptor(el)
    prepareSelectionInterceptor(el)
    prepareRangeTextInterceptor(el)
  }

  el[isPrepared] = isPrepared
}
