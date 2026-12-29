import {type Instance} from '../setup'
import {releaseAllKeys} from '../keyboard'
import {setSelectionRange} from '../event/selection'
import {type Options} from '../options'
import {getContainingShadowRoots} from '../utils'

export interface typeOptions {
  skipClick?: Options['skipClick']
  skipAutoClose?: Options['skipAutoClose']
  initialSelectionStart?: number
  initialSelectionEnd?: number
}

export async function type(
  this: Instance,
  element: Element,
  text: string,
  {
    skipClick = this.config.skipClick,
    skipAutoClose = this.config.skipAutoClose,
    initialSelectionStart,
    initialSelectionEnd,
  }: typeOptions = {},
): Promise<void> {
  // TODO: properly type guard
  // we use this workaround for now to prevent changing behavior
  if ((element as {disabled?: boolean}).disabled) return

  // Closed shadow trees are only known after we stumble upon an element inside of them.
  getContainingShadowRoots(element)

  if (!skipClick) {
    await this.click(element)
  }

  if (initialSelectionStart !== undefined) {
    setSelectionRange(
      element,
      initialSelectionStart,
      initialSelectionEnd ?? initialSelectionStart,
    )
  }

  await this.keyboard(text)

  if (!skipAutoClose) {
    await releaseAllKeys(this)
  }
}
