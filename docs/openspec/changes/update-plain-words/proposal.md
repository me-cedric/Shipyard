# Plain words: one word for one thing on three screens

## Why

The review of all screens (2026-12-04) found three places where a word misleads a person or names two things:

- The question before a project closes has the button Keep them working. The button also closes the project, and its text does not say so. Its neighbour says Stop them and close.
- The Submit review dialog says Request changes. The review panel of the same pull request says Ask for changes, and the two lists have a different order.
- The fourth view of Flow has the name Done. The filter of that view has a state with the name Done too. One word names the view and one of its filters.

A requirement names each of these words, so the words change here first.

## What Changes

- The close question offers Cancel, Stop them and close, and Keep them working and close.
- The Submit review dialog offers the verdicts Approve, Ask for changes and Comment, in the order of the review panel.
- The views of Flow are Flow, List, Finished and Health. The run state Done keeps its name.

No behaviour changes. Each action stays where it is.

## Impact

- Affected capabilities: `ux-declutter` (REQ-049), `shell-setup-rights` (REQ-012), `factory` (REQ-027), `app-redesign` (REQ-010).
- Affected code/docs: the texts in `src/lib/i18n/` (four languages), `src/features/code/submit-review.tsx`, the tests and the end-to-end suites that name the words, `docs/guide/` (four languages), `docs/designs/screens.json`, `docs/delivery/test-plans/`, both changelogs.
- Not in this change: the author action Package of Setup / Extensions keeps its word. It is an expert page (owner decision of 2026-11-27).
