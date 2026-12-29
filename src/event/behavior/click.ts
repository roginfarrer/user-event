import {
  cloneEvent,
  delegatesFocus,
  findClosest,
  getWindow,
  isElementType,
  isFocusable,
  isShadowIncludingDescendant,
} from '../../utils'
import {blurElement, focusElement} from '../focus'
import {behavior} from './registry'

behavior.click = (event, target, instance) => {
  // The activation behavior of a label applies to its descendants in the flat tree,
  // e.g. to elements that are slotted into a label in a shadow tree.
  const context = findClosest(target, isLabelable)
  const control = context && isElementType(context, 'label') && context.control
  // The label does not activate its control for interactions with the control itself.
  if (control && !isShadowIncludingDescendant(target, control)) {
    return () => {
      // A shadow host delegating focus is activated without being focusable itself.
      if (isFocusable(control) || delegatesFocus(control)) {
        focusElement(control)
        instance.dispatchEvent(control, cloneEvent(event))
      }
    }
  } else if (isElementType(target, 'input', {type: 'file'})) {
    return () => {
      // blur fires when the file selector pops up
      blurElement(target)

      target.dispatchEvent(new (getWindow(target).Event)('fileDialog'))

      // focus fires after the file selector has been closed
      focusElement(target)
    }
  }
}

function isLabelable(element: Element): element is HTMLElement {
  return element.matches('button,input,label,select,textarea')
}
