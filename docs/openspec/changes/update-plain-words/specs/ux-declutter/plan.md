# Plan: update-plain-words

Spec: [spec.md](spec.md)
Date: 2026-12-06

## Summary

Three text changes in four languages and one order change in a dialog. No new component, no new key except where a text moves.

## Technical Context

| Item | Decision |
| ---- | -------- |
| Stack/runtime | React and the i18n files of the tree |
| Dependencies | None new |
| Data/storage | None |
| APIs/contracts | None. The verdict values (`approve`, `request_changes`, `comment`) keep their names |
| Risks | A test, an end-to-end suite or the picture script names an old word: search each old word before the checks run |

## Affected Surfaces

- Code: `src/lib/i18n/code.ts`, `src/lib/i18n/es/code.ts`, `src/features/code/submit-review.tsx`, `src/lib/i18n/shell-fn.ts`, `src/lib/i18n/workspace.ts`, `src/lib/i18n/flow.ts`, and the German and Spanish files of the same names
- Tests: `src/features/code/*.test.tsx`, `e2e/code.spec.ts`, `e2e/projects.spec.ts`, `e2e/factory.spec.ts`, `e2e/delivery.spec.ts`, `e2e/personas/developer.persona.ts`, `scripts/screenshots.ts`
- Docs/specs: this change, `docs/guide/` (four languages), `docs/designs/screens.json`, `docs/delivery/test-plans/{ux-declutter,code,shell-setup-rights,factory}.feature`, both changelogs

## Approach

1. Change each text in the four languages. The Submit review dialog reads the word of the review panel, so one key holds it.
2. Order the verdicts of the dialog as Approve, Ask for changes, Comment.
3. Update each test and each document that names an old word.

## Validation

```bash
pnpm typecheck
pnpm lint
pnpm test
CI=1 npx playwright test
pnpm test:personas
```

## Docs And Spec Sync

- [x] Spec still matches intended behavior.
- [x] The guide (four languages) names the new words.
- [x] `docs/designs/screens.json` names the view Finished.
- [x] Both changelogs have the same number of bullets.
