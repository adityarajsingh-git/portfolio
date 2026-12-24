# Portfolio — Adityaraj Singh

Single-page portfolio: one `index.html` (inline CSS and JS), no build step, no runtime dependencies.
Other files: `avatar.webp`, `favicon.svg`, `resume.pdf`.

## Checks

**Gate** (HTML validity, must pass before every commit):

    npx --yes html-validate index.html

**Browser check** (`scripts/check.js`): drives the page in a system Chrome with `playwright-core`.
Neither is a repo dependency, so point `NODE_PATH` at any `node_modules` containing `playwright-core`:

    NODE_PATH=/path/to/node_modules node scripts/check.js

It takes a minute or two. On success it prints `all checks passed (N sections)`; on failure it prints
`FAILED in section N: <name>` and the assertion message. Sections are the `step("...")` markers in the file
and share page state, so they cannot be run one at a time.

Coverage: project dialog (open, skip, step, swipe, Back, deep links), theme and pause-animations toggles,
skills tabs, search and evidence panel, experience collapse and timeline, contact topics, command palette (every command is run),
keyboard-only Tab walkthrough, fault isolation between script blocks, performance budget (size, requests), link/id integrity and the résumé size label, print page count, WCAG contrast / focus / target size in both themes,
forced colors, text spacing, 200% zoom, no-JS fallbacks and page errors.

## Updating content

- Replacing `resume.pdf`: update the `(PDF, N KB)` label in the contact section. The browser check fails if it is stale.
- Adding a project card with `data-project`: add its entry to `SHIP` in the script so the dialog and palette pick it up.
