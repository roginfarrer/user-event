/**
 * Tests that are known to fail in real browsers.
 *
 * The suite has been written against jsdom and a hidden Chrome window (Toolbox).
 * These tests are skipped in Vitest browser mode, so that new failures stand out.
 * The lists have been recorded by running the suite on `main` in each browser.
 * Tests under `shadow/` are the exception: They cover behavior that differs between browsers.
 * Some of the tests fail only occasionally (e.g. depending on the timing of the browser).
 *
 * Remove an entry when the test or the implementation is fixed.
 */
export const knownIssues: Record<string, string[] | undefined> = {
  chromium: [
    "tests/environment/focus.ts > focus events are not dispatched in (hidden) browser window",
    "tests/event/selection/index.ts > update selection when moving focus into element with own selection implementation > replace extended selection in contenteditable with cursor at start",
    "tests/event/selection/index.ts > update selection when moving focus into element with own selection implementation > replace extended selection in contenteditable with cursor in first text",
    "tests/event/selection/index.ts > update selection when moving focus into element with own selection implementation > retain cursor position in contenteditable",
    "tests/keyboard/index.ts > disabling activeElement moves action to HTMLBodyElement",
    "tests/pointer/click.ts > label > click nested FACE per label",
    "tests/pointer/select.ts > focus event handler can override selection",
    "tests/utils/dataTransfer/DataTransfer.ts > create DataTransfer > items.add follows the standard",
    "tests/utils/dataTransfer/DataTransfer.ts > create DataTransfer > normalize format shorthands",
  ],
  firefox: [
    "tests/environment/focus.ts > focus events are not dispatched in (hidden) browser window",
    "tests/environment/select.ts > `Selection.setBaseAndExtent()` resets input selection in browser",
    "tests/event/behavior/keypress.ts > do not submit form on Enter with a single month input",
    "tests/event/behavior/keypress.ts > do not submit form on Enter with a single week input",
    "tests/event/behavior/keypress.ts > submit form on Enter with non-blocking controls: <input type=\"month\"/>",
    "tests/event/behavior/keypress.ts > submit form on Enter with non-blocking controls: <input type=\"week\"/>",
    "tests/event/selection/index.ts > update selection when moving focus into element with own selection implementation > replace extended selection in contenteditable with cursor at start",
    "tests/event/selection/index.ts > update selection when moving focus into element with own selection implementation > replace extended selection in contenteditable with cursor in first text",
    "tests/keyboard/index.ts > disabling activeElement moves action to HTMLBodyElement",
    "tests/pointer/click.ts > label > click nested FACE",
    "tests/pointer/click.ts > label > click nested FACE per label",
    // Firefox activates the label for clicks on or inside of a form-associated custom element.
    "tests/shadow/pointer.ts > label > click in shadow tree of labeled control",
    "tests/shadow/pointer.ts > label > click label of control delegating focus",
    "tests/utils/dataTransfer/DataTransfer.ts > create DataTransfer > items.add follows the standard",
  ],
  webkit: [
    "tests/clipboard/cut.ts > without Clipboard API > skip using missing API",
    "tests/document/index.ts > trigger `change` event if value changed per user input",
    "tests/environment/focus.ts > focus events are not dispatched in (hidden) browser window",
    "tests/event/behavior/keypress.ts > do not submit form on Enter with a single month input",
    "tests/event/behavior/keypress.ts > do not submit form on Enter with a single week input",
    "tests/event/behavior/keypress.ts > submit form on Enter with non-blocking controls: <input type=\"month\"/>",
    "tests/event/behavior/keypress.ts > submit form on Enter with non-blocking controls: <input type=\"week\"/>",
    "tests/event/dispatchEvent.ts > prevent replaced default behavior",
    "tests/event/dispatchEvent.ts > replace default behavior",
    "tests/event/input.ts > input on <input value=\"abcd\"/> > deleteContentBackward at start",
    "tests/event/input.ts > input on <input value=\"abcd\"/> > deleteContentBackward collapsed",
    "tests/event/input.ts > input on <input value=\"abcd\"/> > deleteContentBackward extended",
    "tests/event/input.ts > input on <input value=\"abcd\"/> > deleteContentForward at end",
    "tests/event/input.ts > input on <input value=\"abcd\"/> > deleteContentForward collapsed",
    "tests/event/input.ts > input on <input value=\"abcd\"/> > deleteContentForward extended",
    "tests/event/input.ts > input on <input value=\"abcd\"/> > overwrite content with same value",
    "tests/event/input.ts > maxlength > delete data when maxlength is reached",
    "tests/event/selection/index.ts > move selection > move cursor in input",
    "tests/event/selection/index.ts > range on input",
    "tests/event/selection/index.ts > update selection when moving focus into element with own selection implementation > replace extended selection in contenteditable with cursor at start",
    "tests/event/selection/index.ts > update selection when moving focus into element with own selection implementation > replace extended selection in contenteditable with cursor in first text",
    "tests/event/selection/index.ts > update selection when moving focus into element with own selection implementation > retain cursor position in contenteditable",
    "tests/event/selection/selectAll.ts > select all in input",
    "tests/keyboard/index.ts > continue typing with state",
    "tests/keyboard/index.ts > disabling activeElement moves action to HTMLBodyElement",
    "tests/keyboard/index.ts > type asynchronous",
    "tests/keyboard/keyboardAction.ts > pressing and releasing keys > fires event multiple times and releases key",
    "tests/keyboard/keyboardAction.ts > pressing and releasing keys > fires event multiple times for multiple keys",
    "tests/keyboard/keyboardAction.ts > pressing and releasing keys > fires event multiple times without releasing key",
    "tests/keyboard/keyboardAction.ts > pressing and releasing keys > fires event with releasing key twice",
    "tests/keyboard/keyboardAction.ts > pressing and releasing keys > fires event without releasing key",
    "tests/keyboard/keyboardAction.ts > prevent default behavior > per keydown handler",
    "tests/keyboard/keyboardAction.ts > prevent default behavior > per keypress handler",
    "tests/pointer/click.ts > label > click nested FACE per label",
    "tests/pointer/select.ts > focus event handler can override selection",
    "tests/utility/clear.ts > throw error when clear is impossible > abort if selecting content is prevented",
    "tests/utility/type.ts > can skip the initial click",
    "tests/utility/type.ts > keep the typed string in `<input type=\"number\"/>`: -.5",
    "tests/utility/type.ts > keep the typed string in `<input type=\"number\"/>`: -0",
    "tests/utility/type.ts > keep the typed string in `<input type=\"number\"/>`: 007",
    "tests/utility/type.ts > keep the typed string in `<input type=\"number\"/>`: 1.50",
    "tests/utility/type.ts > keep the typed string in `<input type=\"number\"/>`: 1e3",
  ],
}
