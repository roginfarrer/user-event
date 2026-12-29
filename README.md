<div align="center">
<h1>user-event</h1>

<a href="https://www.joypixels.com/profiles/emoji/1f415">
  <img
    height="80"
    width="80"
    alt="dog"
    src="https://raw.githubusercontent.com/testing-library/user-event/main/other/dog.png"
  />
</a>

<p>Fire events the same way the user does</p>

<br />

[**Read The Docs**](https://testing-library.com/docs/user-event/intro)

<br />

<!-- prettier-ignore-start -->
[![Build Status][build-badge]][build]
[![Code Coverage][coverage-badge]][coverage]
[![version][version-badge]][package]
[![downloads][downloads-badge]][npmtrends]
[![MIT License][license-badge]][license]
[![All Contributors][all-contributors-badge]](#contributors)
[![PRs Welcome][prs-badge]][prs]
[![Code of Conduct][coc-badge]][coc]
[![Discord][discord-badge]][discord]
<!-- prettier-ignore-end -->

</div>

> [!IMPORTANT] > **Considering this for new tests?** If your tests can run in a
> real browser, prefer that over simulating events in jsdom.
>
> - [Vitest Browser Mode](https://vitest.dev/guide/browser/) includes a
>   `userEvent` from `vitest/browser` that mirrors this API but drives a real
>   browser (recommended over this package in browser mode).
> - [Playwright](https://playwright.dev) has first-class locator actions
>   (`click()`, `fill()`, `press()`, etc.) with auto-waiting - usually the
>   better choice for E2E and Playwright component tests.
>
> This package is still reasonable for **jsdom/happy-dom** Testing Library
> tests. Details and recommendations:
> [#1319](https://github.com/testing-library/user-event/issues/1319).

## Changes in this fork

This fork is based on upstream
[`v14.6.15`](https://github.com/testing-library/user-event/releases/tag/v14.6.15)
and adds support for web components and shadow DOM. The public API is unchanged.

### Shadow DOM support

| Area                                | Upstream                                                    | This fork                                                                                                | Upstream issue / PR                                                                                                                  |
| ----------------------------------- | ----------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| Focus on click                      | Stops at the shadow root                                    | Follows the flat tree (slotted element → slot → shadow host) and honors `delegatesFocus`                 | [#1038](https://github.com/testing-library/user-event/pull/1038)                                                                     |
| `tab()`                             | Ignores shadow trees                                        | Every shadow root and `<slot>` is its own `tabindex` scope, inserted at the position of its host or slot | [#1040](https://github.com/testing-library/user-event/pull/1040)                                                                     |
| `clear()`                           | Throws "could not be focused" for elements in a shadow tree | Checks the focused element inside of shadow trees                                                        | [#1143](https://github.com/testing-library/user-event/issues/1143), [#1337](https://github.com/testing-library/user-event/pull/1337) |
| `copy()`, `cut()`, `paste()`        | Target the shadow host                                      | Target the focused element inside of the shadow tree                                                     | [#1033](https://github.com/testing-library/user-event/pull/1033)                                                                     |
| Radio arrow keys and tab stops      | Group radios by name across the document                    | Group radios by name, form owner and tree                                                                | [#1374](https://github.com/testing-library/user-event/pull/1374)                                                                     |
| Labels                              | Do not cross slots                                          | Activate along the flat tree; never reach into another shadow tree                                       |                                                                                                                                      |
| Hover, visibility, `pointer-events` | Walk the light tree                                         | Walk the flat tree; children of a host without a slot count as not rendered                              |                                                                                                                                      |
| Contenteditable and text selection  | Read a selection that browsers retarget to the shadow host  | Read per `Selection.getComposedRanges()`, write per `setBaseAndExtent()`                                 | [#1026](https://github.com/testing-library/user-event/issues/1026)                                                                   |
| `selectOptions()`                   | Finds options in the light tree                             | Also finds options in the shadow tree of a custom listbox                                                |                                                                                                                                      |
| Closed shadow roots                 | Not supported                                               | Supported once user-event has dispatched an event on an element inside (see limitations)                 |                                                                                                                                      |

```js
const input = document
  .querySelector('my-input')
  .shadowRoot.querySelector('input')

await user.type(input, 'foo')
await user.tab() // moves on in the order a real browser uses
await user.clear(input)
```

### Changed behavior outside of shadow trees

- Radios with the same name in different forms are no longer one group for arrow
  keys and tab stops.
- A label does not click its control again if the click happened inside of the
  control.
- Elements with an invalid `tabindex` (e.g. `tabindex="abc"`) are no longer
  dropped from the tab sequence, and `tab()` no longer gets stuck on a
  `<body tabindex>` or on an active element that is not focusable.
- `clear()`, `copy()`, `cut()` and `paste()` resolve the active element like
  `keyboard()` does.

### Limitations

- jsdom does not implement `delegatesFocus`, `Selection.getComposedRanges()` or
  a document selection inside of a shadow tree. Focus delegation and editing a
  `contenteditable` in a shadow tree only work in a real browser.
- A closed shadow root is only known after user-event dispatched an event on an
  element inside of it, or after such an element has been passed to `type()`.
  Until then e.g. `tab()` skips the tree and slot assignments are unknown.
- `click(host)` on a host with `delegatesFocus` moves focus to the delegate, but
  the click is dispatched on the host. Pass the inner element to click it.
- Where browsers disagree, one behavior had to be chosen:
  - A host with `delegatesFocus` and nothing focusable inside moves focus to
    `<body>` (Chrome, Safari). Firefox focuses the closest focusable ancestor.
  - A click in a delegating shadow tree moves focus to the delegate, even if a
    slotted element is focused (Firefox, Safari). Chrome retains the focus.
  - `tab()` from a focused host with `tabindex="-1"` enters its shadow tree
    (Chrome, Firefox). Safari skips it.
- Firefox dispatches a second click on a form-associated custom element that is
  nested in its label. This also happens with upstream.

### Tests in real browsers

The test files can now also be run in Chromium, Firefox and WebKit per
[Vitest Browser Mode](https://vitest.dev/guide/browser/). The expectations in
`tests/shadow` have been recorded per real input in all three browsers.

```sh
npx playwright install chromium firefox webkit # once
npm run test:browser
VITEST_BROWSERS=chromium,firefox,webkit npm run test:browser
```

Tests of the existing suite that also fail in a browser on upstream are listed
in `testenv/vitest.known-issues.ts` and skipped. The browser suite is not part
of the CI workflow yet. See [CONTRIBUTING.md](CONTRIBUTING.md).

## The problem

From
[testing-library/dom-testing-library#107](https://github.com/testing-library/dom-testing-library/issues/107):

> [...] it is becoming apparent the need to express user actions on a web page
> using a higher-level abstraction than [`fireEvent`][fire-event]

## The solution

`user-event` tries to simulate the real events that would happen in the browser
as the user interacts with it. For example `userEvent.click(checkbox)` would
change the state of the checkbox.

> [The more your tests resemble the way your software is used, the more
> confidence they can give you.][guiding-principle]

## Issues

Looking to contribute? Look for the [Good First Issue][good-first-issue] label.

### 🐛 Bugs

Please file an issue for bugs, missing documentation, or unexpected behavior.

[**See Bugs**][bugs]

### 💡 Feature Requests

Please file an issue to suggest new features. Vote on feature requests by adding
a 👍. This helps maintainers prioritize what to work on.

[**See Feature Requests**][requests]

### ❓ Questions

For questions related to using the library, please visit a support community
instead of filing an issue on GitHub.

- [Discord][discord]
- [Stack Overflow][stackoverflow]

## Contributors

We most sincerely thank [the people who make this project
possible][contributors]. Contributions of any kind are welcome! 💚

## License

[MIT](LICENSE)

<!-- prettier-ignore-start -->
[npm]: https://www.npmjs.com
[node]: https://nodejs.org
[build-badge]: https://img.shields.io/github/actions/workflow/status/testing-library/user-event/ci.yml?branch=main&logo=github&style=flat-square
[build]: https://github.com/testing-library/user-event/actions/workflows/ci.yml
[coverage-badge]: https://img.shields.io/codecov/c/github/testing-library/user-event.svg?style=flat-square
[coverage]: https://codecov.io/github/testing-library/user-event
[version-badge]: https://img.shields.io/npm/v/@testing-library/user-event.svg?style=flat-square
[package]: https://www.npmjs.com/package/@testing-library/user-event
[downloads-badge]: https://img.shields.io/npm/dm/@testing-library/user-event.svg?style=flat-square
[npmtrends]: https://www.npmtrends.com/@testing-library/user-event
[license-badge]: https://img.shields.io/npm/l/@testing-library/user-event.svg?style=flat-square
[license]: https://github.com/testing-library/user-event/blob/main/LICENSE
[prs-badge]: https://img.shields.io/badge/PRs-welcome-brightgreen.svg?style=flat-square
[prs]: http://makeapullrequest.com
[coc-badge]: https://img.shields.io/badge/code%20of-conduct-ff69b4.svg?style=flat-square
[coc]: https://github.com/testing-library/.github/blob/main/CODE_OF_CONDUCT.md
[all-contributors-badge]: https://img.shields.io/github/all-contributors/testing-library/user-event?color=orange&style=flat-square
[guiding-principle]: https://twitter.com/kentcdodds/status/977018512689455106
[bugs]: https://github.com/testing-library/user-event/issues?utf8=%E2%9C%93&q=is%3Aissue+is%3Aopen+sort%3Acreated-desc+label%3Abug
[requests]: https://github.com/testing-library/user-event/issues?utf8=%E2%9C%93&q=is%3Aissue+is%3Aopen+sort%3Areactions-%2B1-desc+label%3Aenhancement
[good-first-issue]: https://github.com/testing-library/user-event/issues?utf8=%E2%9C%93&q=is%3Aissue+is%3Aopen+sort%3Areactions-%2B1-desc+label%3Aenhancement+label%3A%22good+first+issue%22
[fire-event]: https://testing-library.com/docs/dom-testing-library/api-events#fireevent
[discord-badge]: https://img.shields.io/discord/723559267868737556.svg?color=7389D8&labelColor=6A7EC2&logo=discord&logoColor=ffffff&style=flat-square
[discord]: https://discord.gg/testing-library
[stackoverflow]: https://stackoverflow.com/questions/tagged/user-event
[contributors]: https://github.com/testing-library/user-event/blob/main/CONTRIBUTORS.md
<!-- prettier-ignore-end -->
