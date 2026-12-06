# Tasks: update-plain-words

Spec: [spec.md](spec.md)
Plan: [plan.md](plan.md)

## Task Rules

- Tests before implementation when behavior changes.
- `[P]` means parallel-safe: no shared files or ordering dependency.
- Every task names the file or command it touches.

## Tasks

- [x] T001 [P] Submit review: the tests of `src/features/code/` and `e2e/code.spec.ts` expect Approve, Ask for changes and Comment in this order; then `src/features/code/submit-review.tsx` and `src/lib/i18n/code.ts` (four languages). `ux-declutter` REQ-049.
- [x] T002 [P] Close question: `e2e/projects.spec.ts` expects Keep them working and close; then `src/lib/i18n/shell-fn.ts` and `src/lib/i18n/workspace.ts` (four languages). `shell-setup-rights` REQ-012.
- [x] T003 [P] Flow views: `e2e/factory.spec.ts`, `e2e/delivery.spec.ts` and `scripts/screenshots.ts` expect Finished; then `src/lib/i18n/flow.ts` (four languages). `factory` REQ-027, `app-redesign` REQ-010.
- [x] T004 Guide in four languages, `docs/designs/screens.json`, the test plans and both changelogs.
- [x] T005 Run the validation commands of `plan.md`.

## Completion Check

- [x] All acceptance criteria are met.
- [x] Required validation passed or failures are marked pre-existing.
- [x] Specs, docs, and code agree.
