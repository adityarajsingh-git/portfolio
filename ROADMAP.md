# Roadmap

Single-page portfolio (`index.html`, no build step). Gate: `npx --yes html-validate index.html`.

## Accessibility
- [x] Keyboard user can skip the nav and jump straight to the main content (skip link + `<main>` landmark).
- [x] Theme toggle exposes its state (`aria-pressed`, fixed label "Dark theme"; pressed = dark).
- [x] Modal traps focus, closes on Esc and returns focus to the trigger.
- [x] Marquee and typed text pause for users with `prefers-reduced-motion` (already shipped).
- [x] Nav link for the section in view is marked `aria-current`.

## Sharing / SEO
- [ ] Sharing the link shows a title, description and image preview (Open Graph + Twitter tags). (owner: needs preview image)
- [x] Browser UI colour matches the theme (`theme-color`, follows the toggle).
- [ ] Search engines get a canonical URL. (owner: final domain)

## Reliability / performance
- [x] Page renders with readable system fallback fonts when Google Fonts fails to load (fallback stacks on `--disp`, `--body`, `--mono`).
- [x] Below-the-fold images lazy-load and have explicit width/height (already shipped: the only image is the above-the-fold avatar, which has width/height; lazy-loading it would hurt LCP).
- [x] Page works with JavaScript disabled (already shipped: reveal hiding is scoped to `html.js`).

## Content
- [x] Resume download shows file size/format in the label ("Résumé ↓ (PDF, N KB)"; size is hardcoded, update when resume.pdf changes).
- [ ] 404 page that links back home. (owner: hosting)

## Polish (added in refresh)
- [x] Native scrollbars and form controls follow the active theme (`color-scheme`).
- [x] Section anchor jumps land with the heading clear of the sticky nav (`scroll-margin-top: 72px` on `section`).
- [x] User can copy the contact email with one click and gets "Copied" feedback (button hidden without JS; failure shows "Copy failed").
- [x] Printing the page produces a clean, light layout (print stylesheet hides aurora/3D/nav, fills counters, shows link URLs; card grids stay two-column).
- [x] External links that open a new tab say so to screen readers (visually hidden "(opens in new tab)").
- [x] Typed hero line has a static fallback when JS is off (already shipped: static "web apps." in the HTML).
- [ ] Footer year is not hardcoded stale text. (owner: decide whether to automate)

## Reliability (refresh 2026-12-05)
- [x] When browser storage is blocked (private mode, strict cookie settings), the page still loads with the `js` class set and the theme toggle still switches theme and updates `aria-pressed`.
- [x] Project cards announce that they open a dialog (`aria-haspopup="dialog"`).
- [x] Page behind the project modal is not reachable by screen readers while it is open (`inert` on nav/main/footer; checked in headless Chrome).
- [x] Mobile nav links scroll the active link into view in the horizontally scrolling nav (scroll-spy calls `scrollIntoView`, nearest on both axes).
- [x] Hero parallax and cursor ring are disabled while the modal is open (already shipped: the full-screen modal overlay receives the mouse events, so hero parallax cannot fire; the ring stays visible above the modal on purpose).
- [ ] Add `apple-touch-icon` and web manifest. (owner: needs PNG icon)

## Polish (refresh 2026-12-11)
- [x] Scrolling back up to the hero clears the active nav link and `aria-current` (today the last section stays highlighted).
- [x] Clicking "Copy" repeatedly keeps "Copied" visible for a full 2 s after the last click (clear the previous reset timer).
- [x] The "AS_" logo scrolls back to the top of the page (link to `#`, labelled "Back to top").
- [x] Project dialog content is reachable on short viewports (landscape phone): the pane scrolls instead of clipping (already shipped: `.m-pane` has `max-height:88svh;overflow:auto`).
- [x] Screen readers hear the dialog's final state ("live in production") without waiting for the typing animation (`role=status` sr-only line set on open; animated terminal is `aria-hidden`).
- [x] Progress bar stays at 0% instead of producing an invalid width when the page is not scrollable.
- [x] Dialog title bar (with the close button) stays pinned while the pane scrolls on short viewports (`position:sticky` on `.m-bar`).

## Polish (refresh 2026-12-20)
- [x] User can skip the project dialog's typing/deploy animation with a "Skip" button and see the final state at once.
- [x] Copy-email button falls back to `execCommand('copy')` when `navigator.clipboard` is unavailable (insecure origin, old browser).
- [x] The dialog's screen-reader status is derived from the same data as the visual terminal lines instead of a duplicated sentence (built from the last `termLines` entry; the broader single-structure refactor stays open above).
- [x] Opening a project dialog from the URL hash (`#project-sn2`) works, so a project can be linked directly (hash is set while open, cleared on close).
- [x] Pane scroll position resets to the top when the dialog opens a different project.
- [x] Theme toggle follows OS colour-scheme changes while the user has not chosen a theme explicitly.
- [ ] Light theme checked visually for the sticky dialog title bar and the print layout. (owner: needs eyes on a real browser)

## Project dialog (refresh 2026-12-24)
- [x] User can step between the open-source projects inside the dialog with Prev/Next buttons and the arrow keys, with a "1 / 2" position indicator; the URL hash follows.
- [x] Project dialog data (code tokens, terminal lines, status text) lives in one structure so the screen-reader status is built from the same lines as the visual terminal (`SHIP[key].lines` / `.live`; terminal built with DOM nodes, no innerHTML).
- [ ] Project cards that are not clickable (Docprime, PII Interceptor) say why in text, not only via the confidential note. (owner: wording decision)
- [x] Contact section offers a LinkedIn/GitHub link row with the same new-tab announcement (already shipped: GitHub, LinkedIn and X buttons).
- [x] Section headings expose an anchor link (`#work`, `#skills`) on hover/focus (always faint on touch, hidden in print).
- [x] Automated browser check (`scripts/check.js`, playwright-core + system Chrome, not a repo dependency) covering dialog open/skip/step/close/deep link/theme/anchors.
- [ ] Add a `package.json` with playwright-core as a devDependency so `scripts/check.js` runs without NODE_PATH. (owner: decide on adding tooling to a no-build repo)

## Project dialog extras (2026-12-24)
- [x] User can replay a project's build animation, copy a link that reopens that project (with "Link copied"/"Copy failed" feedback), and swipe left/right on touch to step between projects. Copy logic is shared with the contact email button (`copyText`).
- [ ] Light theme visually checked for the dialog action row, Prev/Next and the anchors. (owner: needs eyes on a real browser)
- [ ] Dialog shows a per-project "what I learned" note under the terminal. (owner: needs copy)

## Motion & accessibility (refresh 2026-12-24)
- [x] User can pause all decorative animation (marquee, typed hero line, aurora, cube, skill rings, logo blink, counters, heading reveals) with a nav toggle, the choice persists, and the toggle is hidden when the OS already asks for reduced motion (WCAG 2.2.2).
- [x] Browser Back closes the project dialog instead of leaving the page (a user-opened dialog pushes one history entry, stepping replaces it, deep-link loads push none; Forward reopens; covered by `scripts/check.js`).
- [x] Project dialog closes on backdrop click (already shipped) and swipe-down from the top of the pane on touch, with the same focus return as Esc.
- [x] `scripts/check.js` covers no-JS rendering of the contact section (mailto link visible, copy button hidden).
- [x] `scripts/check.js` checks the light theme at 360/768/1280, fails on horizontal overflow and saves full-page screenshots to `/tmp/portfolio-light-<w>.png`.
- [x] Experience entries collapse to title + org on mobile (≤640px) with a Show/Hide details button (`aria-expanded`, newest entry open, no-JS shows everything; covered by `scripts/check.js`).
- [x] Skills chips can be filtered by group with a keyboard-operable tab list (All / Web & Mobile / Backend & Data / Delivery; arrows, Home/End, hidden without JS; covered by `scripts/check.js`).
- [x] Print layout includes every experience bullet (collapsed entries are forced open, toggles hidden, single column). Page count not measured; follow-up below.
- [x] Print layout fits three A4 pages (measured by `scripts/check.js` via headless Chrome `page.pdf`; hero min-height removed, showcase/section numbers/tabs/résumé button hidden, tighter padding and 10.5pt text). Page 3 is nearly full, so adding print content will trip the check.
- [ ] Print layout eyeballed in a real browser print preview. (owner: needs eyes)

## Quality pass (refresh 2026-12-24, part 2)
- [x] All text meets WCAG AA contrast (4.5:1, 3:1 for large text) in both themes, guarded by `scripts/check.js` (text on gradients and decorative mockups is skipped; those need an eyeball check).
- [x] Every interactive element shows a visible focus indicator in both themes, asserted by the browser check while tabbing through the page (already shipped; now guarded).
- [x] In forced-colors (Windows high contrast) mode cards, buttons, tabs and the focus ring stay distinguishable (`@media (forced-colors:active)`; check emulates it, but only asserts borders and focus ring, so a real Windows eyeball is still worthwhile).
- [x] Interactive controls are at least 24x24 CSS px (WCAG 2.5.8) at 360px, asserted by the browser check (inline links inside paragraphs exempt).
- [x] Sharing the link shows title and description in Open Graph / Twitter text-only cards plus JSON-LD `Person` data (image and canonical stay owner items above).
- [x] Page stays usable at 320px with WCAG text-spacing overrides, asserted by the browser check (found and fixed a 2px nav overflow). True 200% browser zoom not emulated.
- [x] Off-screen sections (work, experience, skills) skip rendering work (`content-visibility:auto`) without breaking anchor jumps or scroll-spy. Intrinsic sizes are hand-measured per breakpoint (<641, 641–1099, ≥1100) minus section padding, so jumps land as before; `#contact` is left out (last section, short; an estimate error there lands it under the nav). Guarded by `scripts/check.js` at 360/1000/1280. Follow-up: re-measure if section content changes.
- [x] `scripts/check.js` blocks Google Fonts and asserts the hero renders with the fallback stack, no page errors and no failed requests besides fonts.

- [x] Contrast of text on gradient and glass backgrounds (hero, cards, stats, chips, gradient buttons) is measured from a screenshot with text hidden and the worst pixel under each text rect, in both themes at 1000/360px, guarded by `scripts/check.js`. Fixed: résumé size label in the glow button, light `--amber-t` and `--dim`.
- [x] Contrast of text inside decorative `role=img` mockups and gradient-clipped text (the hero typed line is the only clipped text; the name is solid) is measured in both themes at 1000/360px; clipped text is checked against every gradient stop. Fixed: mockup title bars (#67645d), phone user bubbles, typed-line gradient in light theme (1.5:1) via `--amber-t`/`--amber-hi-t`/new `--ember-t`.

## Contact & navigation (refresh 2026-12-24, part 3)
- [x] Visitor can pick why they are writing (Roles / Side project / Just a chat) in the contact card and the email link opens with a matching subject and starter body; without JS it stays a plain mailto.
- [x] A "Back to top" button appears after the hero is scrolled past, is keyboard reachable, respects the pause-animations setting and is hidden in print (focus moves to the logo link).
- [x] Keyboard user can press `?` (or use the footer button) to see a short list of shortcuts (dialog arrows, Esc, theme) in an accessible native `<dialog>` that traps focus and returns it; `T` also toggles the theme. Ignored while the project dialog is open or with modifier keys.
- [x] Section jumps from the nav and heading anchors move focus to the target section heading so screen-reader users hear where they landed.
- [x] Skills filter choice is reflected in the URL hash (`#skills-web`, `#skills-backend`, `#skills-delivery`; All = `#skills`) so a filtered view can be shared; deep links and hash edits select the tab and scroll to the section; covered by `scripts/check.js`.
- [x] Browser check also runs the page at 200% zoom equivalent (see part 5).
- [x] Footer states when the page was last updated, taken from `document.lastModified`; hidden when the host sends no Last-Modified header (value would be "now").

- [ ] Light theme visually checked for the back-to-top button and shortcuts dialog. (owner: needs eyes on a real browser)

## Navigation & power-user (refresh 2026-12-24, part 4)
- [x] Visitor can press Ctrl/Cmd+K (or use a footer button) to open a command palette: type to filter, arrows + Enter to run. Commands: jump to a section, open a project, copy email, download résumé, toggle theme, pause animations, show shortcuts. Native `<dialog>`, listbox semantics, empty state "No matches", covered by `scripts/check.js`.
- [x] Command palette appears in the shortcuts list and is announced to screen readers (result count via `role=status`).
- [x] Browser check also runs the page at 200% zoom equivalent (see part 5). (already listed above)
- [x] Skills chips can be searched by typing in the skills section (search box combines with the group tabs; live count via `role=status`, empty state "No skills match", Escape clears; hidden without JS and in print; covered by `scripts/check.js`).
- [x] Experience section is a vertical timeline on desktop (>=1100px: one column, rail with a dot per role); tablet/mobile keep the card grid and the mobile collapse. Covered by `scripts/check.js`; desktop `contain-intrinsic-size` re-measured (1263px).
- [ ] Light theme timeline rail/dots checked on a real browser. (owner: needs eyes)
- [ ] Project cards that are not clickable say why in text. (owner: wording)
- [x] Code samples in the dialog are `translate="no"` / `dir="ltr"` (see part 5).
- [x] Clicking a section heading anchor also copies the full section link, with a ✓ / ! glyph and a status announcement (reuses `copyText`; covered by `scripts/check.js`).
- [ ] Offline support: service worker caching the single page and assets. (owner: decide on SW in a no-build repo)
- [x] Hero typed line cycles through several roles and pauses with the global pause-animations toggle (already shipped). Open: pause-on-hover, roles in a data attribute.

## Hero, code samples & zoom (refresh 2026-12-24, part 5)
- [x] Hero typed line: roles live in markup (`data-roles`), typing pauses while the pointer is on the line (keyboard users use the pause toggle), and screen readers get a stable label instead of the changing text.
- [x] Code samples in the project dialog are marked `translate="no"` and `dir="ltr"` so page translation and RTL contexts do not mangle them.
- [x] Browser check runs the page at a 200% zoom equivalent (640px viewport, 2x text) and asserts no clipped content or horizontal overflow.
- [x] Project dialog shows keyboard hints (arrows/Esc) as visible text on desktop (hidden on touch).
- [x] Command palette lists the last-used command first (marked "recent") when the query is empty; remembered per tab session via sessionStorage, so nothing persists across visits.
- [x] Contact topic choice survives reload (sessionStorage) and is reflected in the URL hash (`#contact-roles|project|chat`; a hash link wins over the stored choice).
- [x] Skills search highlights the matched text in each chip (`<mark>`).
- [x] Experience: Show/Hide all details button on phones (desktop always shows every entry, so no button there).
- [x] Browser check reports which named section failed (each top-level comment in `scripts/check.js` is a step; failure prints `FAILED in section N: <name>`, success prints the section count). Running one section alone is not supported: sections share page state.

## Integrity, docs & resilience (refresh 2026-12-24, part 6)
- [x] Browser check proves the page's own links are sound: every in-page `href="#..."` has a target, every `target=_blank` link has `rel=noopener` and the new-tab announcement, ids are unique, and the résumé button's "(PDF, N KB)" label matches the size of `resume.pdf`.
- [x] Browser check runs every command-palette command and asserts it does what its label says (section jump, project dialog, theme, shortcuts, copy, résumé link) with no page errors.
- [x] README explains the project, the html-validate gate, how to run `scripts/check.js` (NODE_PATH + system Chrome) and what each check section covers.
- [x] Keyboard-only walkthrough check: Tab from the top reaches every interactive control in a sensible order, never gets trapped, and every focus stop shows a visible ring (page, dialogs open and closed).
- [x] If one enhancement script block throws, the rest of the page still works (each init block isolated; check injects a failure and asserts nav, theme and contact still function).
- [x] Performance budget check: `index.html` size, number of requests and no render-blocking third-party script are asserted, so growth is noticed.
- [x] Footer "last updated" and the résumé size label are verified in the check so they cannot silently go stale (see first item; the résumé label is checked, the footer date comes from `document.lastModified` and cannot go stale).

## Shipped
- Dark/light theme with persisted choice
- Résumé download
- Project "ship it" modal, 3D showcase, reduced-motion media query
- html-validate gate config

## Palette search (2026-12-24)
- [x] Command palette finds skills and experience roles as the user types: "Skill: X" prefills the skills search and focuses it, "Role: …" opens a collapsed entry and focuses its heading; neither is listed while the query is empty; covered by `scripts/check.js`.
- [x] Palette also lists project tech tags ("Tech: React — StudyNotion v2", typed-only) that open the matching project; covered by `scripts/check.js`.
- [x] Skills search term is reflected in the URL (`#skills-web?q=redux`, All = `#skills?q=redux`); deep links and hash edits fill the search, malformed encoding is ignored; covered by `scripts/check.js`.

## Skills evidence (2026-12-24)
- [x] Visitor can click a skill chip to see which projects and roles on the page mention it; each entry jumps to the role heading, project card or opens the project dialog. Chips are toggle buttons (`aria-pressed`, one at a time), the count is announced via the skills status line, skills with no match say so, and the panel closes when a filter or search hides the chip. Matching reads the visible text (no second data copy); covered by `scripts/check.js`.
- [ ] Skills chips and the evidence panel checked in the light theme on a real browser. (owner: needs eyes)
- [x] Skills evidence also reachable from the command palette: "Skill: X" filters the search and selects the chip, so the evidence panel opens and the count is announced; covered by `scripts/check.js`.

## Next up (refresh 2026-12-24)
- [x] Skills deep link also selects the chip (exact name, case-insensitive; also on hashchange; partial terms only filter): `#skills?q=redux` with an exact skill name opens the evidence panel, so a shared link shows the places directly.
- [x] Evidence entries show a one-line snippet of the matching text, so the user sees why a project or role is listed.
- [x] Palette lists "Used in: X — place" results for a typed skill, jumping straight to each project or role (listed after the Role results; typed-only); covered by `scripts/check.js`.
- [x] Skills evidence panel keyboard walkthrough in `scripts/check.js` (Tab into the panel, Enter on an entry, focus lands on the target heading).
- [x] Evidence snippet highlights the matched skill with `<mark>` (a late match shifts the snippet window so it is not cut off); covered by `scripts/check.js`.
- [x] Target heading briefly flashes after a jump from the evidence panel, the palette (Role / Used in) and nav/anchor links (`pfLand` helper, `.landed` class; static tint instead of animation under reduced motion or pause-animations); covered by `scripts/check.js`.

## Next ideas (refresh 2026-12-24, part 7)
- [x] Work section can be filtered by tech tag (chips above the grid built from each card's stack line, URL hash `#work?tech=React`, unknown tech shows an empty-state note, count announced via `role=status`; hidden without JS and in print; covered by `scripts/check.js`).
- [x] Experience section can be filtered by skill (native select built from the skill chips, same matcher as the evidence panel, `#experience?skill=React` deep link, count/empty note via `role=status`, hidden in print where every role prints; covered by `scripts/check.js`).
- [x] Palette "Tech:" results for non-clickable cards scroll to the card with the landing flash (resetting the work filter if it hides the card) instead of being omitted; covered by `scripts/check.js`.
- [ ] Browser check split so a single section can run by name (needs state-independent sections).
- [x] Browser check section 8 ("anchor visible on focus") passes again on current Chrome (full run: 49 sections green); no change needed.
- [ ] Light theme visually checked for the work filter chips. (owner: needs eyes)
- [ ] Light theme visually checked for the experience skill select. (owner: needs eyes)
- [ ] Experience filter and work filter combine into one "filter by skill" control across both sections.
