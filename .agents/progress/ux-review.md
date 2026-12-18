# UX, UI and agent experience review (2026-11-26)

Branch: `feature/design-review-ux-improvements-1bae75`, from `main` at `73c4e988`. The change is not committed.

## Goal

A full review of each screen and each state of the app after the redesign. The app must be easy for a person with little technical knowledge, and must keep each function for an expert. The review also covers the atomic structure of `src/ui`, the design skills of agent compass 1.3.0, and the tools and texts that an agent reads.

## Method

1. Baseline: all gates passed on the clean tree.
2. Review: 10 reviewers in fresh contexts (Today and shell, Flow and a feature, Crew and Plan, Library, Code and Setup, design system, agent experience, copy in four languages, accessibility, a click crawl of each page). Result: 222 findings, 18 of them P1.
3. Fix wave 1: five writer lanes, each with a fresh-context review and one repair round. About 170 findings fixed.
4. Fix wave 2: four writer lanes (accessibility, crawl, copy, handoffs of wave 1), then the atomic structure alone.
5. Final review of the whole diff in six areas: 33 findings (1 P1, 11 P2). All 33 fixed, each fix checked in a fresh context.

## What changed

- Confirmations: stop of a session, stop of all agents, take over of a run and Rebalance ask first. A form with typed text asks before the person leaves.
- Today: an answered question leaves Needs you. A card names the agent, not the recipe id.
- Flow: Create opens the new feature on its Brief. A blocked card shows the reason of the agent. A change with no heading shows a title in plain words.
- Code: a commit message and a branch name in plain words are accepted. A dirty-tree error says which files block the action.
- Setup: the Share page shows the real state of the server, with Check and Copy access token in the address card.
- Accessibility: the focus returns to the opener of the assistant panel and of a link card. The page title and the announcement follow the page. The rail grows with the text size. No page scrolls sideways at 960 by 600 or at 200 % zoom.
- Copy: about 170 labels and error texts changed in English, French, German and Spanish. The manual follows.
- Agents: tool inputs have descriptions, an error says the cause and the next step, a cut answer ends with a `[cut: ...]` line, and a refusal names the switch with the words of the Share page.
- Atomic parts: the Library page template is in `src/ui/templates/library-page.tsx`. New shared parts: `Fold`, `Stepper`, `DateButton`, `SetupCard`. Twelve parts with no caller are deleted. `ZoomFrame` is an organism.

## Decisions

- `Board`, `ListDetail`, `Settings` and `BoardColumn` stay, with their gallery rows and tests: `spec:design-system#REQ-005` and `spec:design-system#REQ-006` require them. They have no caller in a page.
- The comment button of a diff line is 24 px, not 44 px: a 44 px button doubles the height of each line.
- The hit area of a splitter is 12 px in the rail and in the inspector, and 6 px in the other places, so that it takes no click from the content.
- Four compass files are now owned by the project (`exclude` in `.agents/compass.json`): the React rule and the e2e skill, in `.claude` and in `.agents`. The lock is in sync.
- The ten folds in chat and stop cards keep their own look. They do not use `Fold`, which is a Setup row.

## Later the same day

- An error with no code shows one plain sentence. `ErrorNotice` holds the raw text behind Details with Copy, and the app log gets it. The mock now fails with typed errors, as Rust does, so a sentence that the interface writes shows as written.
- A feature page has Link a screen and Link a diagram. The pick writes the ref in the proposal of the change with the stamp.
- Outside agents have `ref_read` (`spec:refs#REQ-015`, change `add-outside-ref-read`). It is in the Read files group, obeys the hidden areas and the switch of the source of an item, and gives no file content.
- A broken link in Project health names its target in words. The session panel has an edge. An e2e test covers the splitter hit area of the rail.

## Checks (last run)

| Check | Result |
|---|---|
| `pnpm typecheck`, `pnpm lint` | passed |
| `pnpm test` | passed, 2897 tests |
| `cargo fmt --all --check`, `cargo clippy --workspace --all-targets -- -D warnings` | passed |
| `cargo test --workspace --no-fail-fast` | passed, 2203 tests |
| e2e (own config, port 4493) | passed, 151 tests |
| persona walks (own config, port 4494) | passed, 7 walks |
| `node docs/agent-compass/bin/ac.mjs check --frozen` | passed |
| `openspec validate --all --strict` (pinned 1.15.0, as the app runs it) | passed, 36 items |
| `pnpm ipc:gen` | the generated file does not change |

## After the first try of the build (2026-11-26, evening)

- Code / History draws the commit graph with curves. A test checks that no line of the graph ends in the air; the same check passed on the 600 newest commits of this repository.
- Active sessions: the Claude desktop app is not a session, Claude Code of the desktop app is one, and the process list reads a short process number. On this computer the list went from ten empty rows to the three real sessions.
- A missing right has the error code `missing_right`. An error with no code keeps its cause after the sentence where a view has no Details control: the interface has no log file.
- The owner answered Q-140, Q-154, Q-164 and Q-177. No question is open. The creator names the admins of a new team. German and Spanish were reviewed (about 220 strings changed).
- Semgrep with the five rule packs of CI: 0 findings. Its own download fails on this network (strict certificate check of Python); the rule packs were fetched with curl, with certificate checks on.
- Worktrees: only `main` and this session's worktree are left.

## 2026-11-27

- An admin, and a person who works alone, keeps all rights whatever the personal role (`spec:team-rights#REQ-006`, decision of the owner). The read-only profile still lowers each person.
- 14 built spec changes are archived by hand, as commit `abdf273a` did: 15 new capability folders in `docs/openspec/specs`, and merges into `factory`, `projects`, `shell`, `code`, `delivery`, `refs`, `work`, `sync` and `questions-loop`. Open changes: `add-azure-sign-in`, `add-windows-relay-pipe`, `update-app-redesign`.
- Terminal apps: Wave, Hyper, Tabby and Rio are found, and "Choose an app" keeps a hand-picked app.
- A row never leaves its card: the shared row has a width that a caller class cannot widen, and a guard test scans the source. A measure of 58 pages and 1044 rows in a browser build found 0 rows outside their card.
- A move to another page or sub-page starts at the top. A missing right shows as a plain sentence. Setup / Me shows an Admin badge.
- A check of the atomic structure and of the design skills on the later commits found 8 defects; all are fixed.
- Wave takes no folder from another app (it declares no document type and no URL scheme, and its `wsh` helper works only inside Wave). Shipyard opens Wave, puts `cd '<folder>'` in the clipboard and shows a notice. `terminal_launch` returns the folder that the app did not take.
- Today / Working now and the runs panel of a role show the newest run of each ticket only: an old failed run showed beside a newer run before.
- The built app was checked through its outside server in a portable copy with its own data folder: sign-in, 13 tools, `ref_read`, and the refusals for a path outside the project, a switched-off tool and a call with no token.

## 2026-11-27, later

- About 100 places that showed a failed command as a string now use `ErrorNotice`: four writer lanes by folder, each with a review in a fresh context, then one pass for the 3 defects and the 12 missed places of the reviews.
- A check of a real run (`Security scan findings`) found two engine defects. The reviewer got the first 40 spec files of the project as its criteria: it now gets the spec changes of its ticket (`spec:delivery#REQ-002`). A fix round ran each task of the plan again in a new worktree: one builder now fixes the findings in the run worktree (`spec:delivery#REQ-004`).
- Crew / Recipes: Remove on each step and the budget of the recipe on the chain page. Edit of the limit of each feature opens that budget. `workflows_list` gives the budget of each recipe.
- The Story line of a report is the first sentence of the agent. The Brief card has no "No spec yet" past Spec.
- A hand-picked Wave starts as the detected Wave. The Windows `ask` of the relay has the 120 s wait (`add-windows-relay-pipe` T006).

- The same run stopped at its gates: git starts a worktree with empty submodule folders, and `shipyard-app` reads a file of `docs/agent-compass` at build time. A new worktree now gets a local copy of each submodule at the pinned commit, with no network (`crates/shipyard-git/src/worktree.rs`).
- The stop card: the headline of a stop is the first line of its cause, the agent name is the next step that is not done, and the ticket rows show the recipe of the run and turn Start run off while a run works.

- Owner decisions of 2026-11-27: the border of a form field reaches 3:1 (token `--field-line`); the Narrow top bar switch is gone, with its stored value; the Azure sign-in is set aside (`docs/openspec/deferred/add-azure-sign-in`) and `adr:0017` is accepted; a run agent keeps each MCP server of the person.

- `update-app-redesign` is archived by hand (`docs/openspec/changes/archive/2026-11-27-update-app-redesign`): the new capability `app-redesign` with 37 requirements, and merges into `code`, `design-system`, `factory`, `projects`, `shell` and `sync`. One spec change is open: `add-windows-relay-pipe`. In the archived copy, 29 acceptance boxes stay open: no single test proves each of them.

- Acceptance proof: each of the 28 open acceptance boxes of the redesign has a test (15 new test cases in 7 new `acceptance.test.*` files, the others existed). The table is in `docs/openspec/changes/archive/2026-11-27-update-app-redesign/acceptance-proof.md`.
- Screen pass: three reviewers read the 131 screen pictures of the current build and reported 93 findings. Checked against the pictures and the code: 11 layout defects are fixed (commit row, stat cards, month strip, Skip, scope cards, empty tile, bar names, answer box, rights rows, link card buttons, plugin cards). The other findings are false (the fold of the window, a popover, text that the screenshot script types), a house rule (`80 %`, product words) or a wording proposal with no decision: the list is in the journal of workflow `wf_8bf81d14-1ea`.
- CI on `6115f472`: the five jobs passed, the Windows relay job included.

- Second pass on the screen findings: six writers gave each of the 93 findings a verdict with evidence. 37 fixed, 6 more fixed by the lead (they were outside the writers' folders), 3 fixed before, 31 false or by rule, 3 demo data, 13 wording only. The accessibility tests then caught two of the new changes (a title button under 44 px, a slide name that did not hold its text): both are undone.
- Wording: two English texts changed (`Checks running`). 28 other proposals are not applied: they change product words or a text that a test fixes. The list is in the journal of workflow `wf_b996dddf-73e`.
- Design census on the browser build, 58 routes in the dark and the light look (116 page views, 7052 text nodes): two font families (Geist, Geist Mono; 4 nodes in the system font), each text size and each radius on the token scale, no sideways scroll. The script is not in the repository.
- Atomic layers: `src/ui/layers.test.ts` checks that no layer imports a higher layer or a feature (130 files, 0 faults).
- CI on `b9a2d616`: passed.

- The owner gave Screen Recording access. A picture of the real window of the built app (a portable copy with its own data) showed two defects of Code / History that the browser pictures do not show: both are fixed. Accessibility access is still off, so no tool clicks in the window.
- Windows relay tests (T005): two tests prove the relay with a real server process on each system, through the example `fake_mcp`; a third reads the access list of the pipe. They are in two local commits. The push is refused by the company proxy (Zscaler, HTTP 403 on the upload), so the Windows job has not run them.

- The owner gave Accessibility access. A walk of the real window of the built app (portable copy, real clicks, 21 pictures of the seven places and their section tabs) found five defects that the browser checks do not show at the default window size: the fifth stage of Flow was cut, the section tabs moved sideways between the pages of a place, Crew / Sessions said No sessions above four sessions, a session showed `<synthetic>` as its model, and the actions of a Setup step sat at the fold. All are fixed and seen fixed in the real window.
- Windows relay tests: the Windows job ran them on the temporary branch `ci/windows-relay-tests` and passed. Task T005 of `add-windows-relay-pipe` is done.

## Open

1. `add-windows-relay-pipe`: each task is done. The change waits for its archive.
2. An agent of a run starts with each MCP server of the person's own Claude Code set-up. The owner keeps it so (2026-11-27).
3. The comment button of a diff line is 24 px, by decision (see Decisions).
4. The browser mock does not lower the rights of a member who is not an admin from a personal role.
5. The walk of the real window covered the seven places and their section tabs on a project with no ticket and no run. The pages of a feature and of a run were checked in the browser build only.

## Next session (stopped on 2026-11-27: weekly usage at 85 %, context of the session full)

State: the code of `main` is at `3cb8949f`, CI green on five jobs, the build of that commit is installed. A later commit changes this note only.

1. The six pages of a feature (Story, Brief, Design, Changes, Checks, Chat) are walked in the real window of the build of `3cb8949f` (2026-11-27, portable copy, feature "Windows relay pipe" of an older clone): each page fits the window, the tabs do not move, each empty page has one action. No defect. Still open: the pages of a run in the real window. Use the portable copy in the session scratch folder pattern: a copy of the built app beside a file `portable` and its own data folder, started as a background task. `screencapture -l <window id>` gives the picture, a small `CGEvent` click helper gives the clicks (Accessibility and Screen Recording are granted). A run page needs a run: start one only on a throwaway project with the owner's yes, because it spends money.
2. Wording proposals of the screen review, each with a verdict (30 entries, 2026-11-27). Applied: `Checks running` (two keys had `Checks run`). Kept as they are, with the reason:
   - Product words and names of the app: Recipe, `Limit`, `Handle`, `Other` (the role of a person who picks none), `Keep a receipt`, `Source off: {name}` (the French form needs no gender), `Set up`.
   - A text that a test fixes by decision: `Unrated`, `This item is in the project.`, `Open` (also the name of the list of open projects).
   - Pages for an expert, where the exact word helps: `Server on`, `Agents that use the Shipyard MCP server`, `Check before it applies`, `Package`, `Deploy to {count}`, `Scenarios with no Then step`, `main` and `HEAD` as version values.
   - A label that is right in its row: `Agents` in the tray (it names the switch too), `Usage` as a column, `Day rate`, `Missing: {name}`, `Blocked: the agent cannot go on`, `Review` and `Reply`, `Labels` and `Reviewers`, `Export`, `This is true only if`, `Reports with no form`, `Status in the issue tracker, stage in Shipyard`, the title and the buttons of the close question.
3. `add-windows-relay-pipe` is archived by hand (2026-11-27): the capability `windows-relay` is in `docs/openspec/specs`, each box is ticked with its test, and no spec change is open.
4. Atomic audit past the import direction, run on 2026-11-27: 118 shared parts, no raw colour and no raw size in `src/features` or `src/ui`. Gaps: 32 parts had no gallery row, and six components that three or more features share were in a feature folder (`shell/no-project`, `settings/parts`, `settings/picture-field`, `reports/page-export`, `shell/ref-page`, `onboarding/checklist`). Result: `settings/parts` and `settings/picture-field` are in `src/ui` now; each shared part has a gallery row or a reason in `NO_GALLERY_ROW` of `src/ui/gallery/coverage.test.ts`, and that test fails for a new part with neither. `HtmlPreview` has no row: axe cannot read inside its sandboxed frame, and the gallery accessibility test then hangs. Left in their feature folder, because each needs feature code: `shell/no-project`, `reports/page-export`, `shell/ref-page`, `onboarding/checklist`.
5. Tell the owner again: stop the blocked run "Security scan findings" and start a new one (its folder has no submodule files).
6. The Linux Rust job of `a95eb8a0` failed on one flaky test (`Text file busy` at the start of a fake program). Cause: a write handle of the test process leaked into the fork of another test thread. `shipyard_agents::fake::program` now writes the file through a shell.
7. Stopped on 2026-11-28 at the owner's request, after the release of v0.3.0 (`0f208c5a`). These changes were in the tree at the stop. They are committed on 2026-12-04, with the changelog entries in English and French:
   - A guard test in `src/ui/layers.test.ts`: a component that three features share stays in a feature only with a reason (four are listed).
   - Start an agent on a feature that has a brief and no ticket: the new feature page keeps the title and the change (`flow/feature/start.tsx`, `flow/new-feature.tsx`, `app/router.tsx`).
   - Changes of a run: a finding of a failed gate shows its first line, then eight lines of the log (`factory/runs/run-changes.tsx`).
   - Chat of a run: no typing line on a blocked or paused run (`flow/feature/chat.tsx`). The restart note of the engine has a sentence in four languages (`home/event-sentence.ts`).
   - Checks of a run: a failed check shows the line that names the problem (`flow/feature/checks.tsx`).
   - The test `shows the escalation` of `factory/runs.test.tsx` failed in about one run of four. Cause: the menu of a page takes no click for a moment after it opens, so the click closed it and selected nothing. The helper `openHappened` now clicks the item again until the card shows its lines (0 failures in 15 runs under load). The helpers of the same name in `factory/run-detail.test.tsx` and `flow/feature/needs.test.tsx` have the old form: change them if one of them fails.
   Checks on 2026-12-04: `pnpm typecheck`, `pnpm lint`, `pnpm test` (2962), the end-to-end suite (151), the persona walks (7), `cargo fmt`, `cargo clippy`, `cargo test` (2216), `pnpm ipc:check`, `ac check`, `openspec validate` (36). The Playwright browser build was not in the cache: the two suites ran on the installed Chrome (`channel: "chrome"` in a config copy). Semgrep did not run on this computer (the company proxy stops the download of the rule packs): the security workflow of CI runs it.
   The five fixes are confirmed in the real window of the build of this tree: the log under a finding, no typing line on the blocked run, the problem line of a failed check, the restart sentence in the events of the run, and Start an agent that keeps the title.
   Seen in that walk: Today / Needs you said Nothing needs you while the run "Security scan findings" was blocked. Cause: the engine writes no message when a run escalates, and the browser mock has one, so the tests did not show it. Fixed on 2026-12-04 (`spec:factory#REQ-053`): a run in `Blocked` or `Paused` stays in Needs you until it goes on, unless a question, an approval or a message that is not read of that run asks already (`src/lib/home/index.ts`, `StopRow` in `home/inbox/inbox.tsx`). The stop row names the agent of the step (`agentOf`): a run that stopped between two steps showed "Agent".
   Checks showed `cargo clippy` as Pass while Changes listed a finding of that gate. Cause: with no pull request, Checks showed the last checks of the project folder, not the checks of the run. Fixed on 2026-12-04: Checks reads the `gate` list of the last `review` event of the run (`gateOf` in `flow/feature/checks.tsx`) and shows it under Checks of this feature. Order: pull request checks, else the checks of the run, else the project checks.
   All 131 scenes of `scripts/screenshots.ts` rendered on 2026-12-04 into a scratch folder with a listener for page errors: no error page, no script error. The only console error is a 404 for `favicon.ico` of the browser preview, which the desktop window does not ask for.
   Checks after these two fixes: `pnpm typecheck`, `pnpm lint`, `pnpm test` (2965), the end-to-end suite (151), the persona walks (7). No Rust file changed.
   Review of all screens on 2026-12-04, with three workflows. Eight reviewers read the 131 pictures: 273 claims on 120 screens. Ten verifiers checked each claim against the picture and the code: 72 real, 118 taste, 52 intended, 21 mock data, 10 not reproduced. Four workers fixed 69 of the real ones on separate files, and one reviewer read the diff in a fresh context.
   Kept: 62 findings (56 distinct changes), listed by area in the changelog. Taken back after the review:
   - Four renames that a requirement names: Keep them working (`spec:shell-setup-rights#REQ-012`), Request changes (`spec:ux-declutter#REQ-049`), Package (`spec:extensions`, the author tools), and Done as the name of the section of Flow (the guide and the switch use it). A rename there starts with an OpenSpec change.
   - The filled server address of Library / API: the app sends a request only to a server that the contract declares as written, so the filled address was refused.
   - The currency before the day rate of a person: the sheet came from a capacity warning only, so most opens showed EUR.
   - Index again keeps its word beside Index.
   Not done, follow-ups: the agent names differ between the cards of Flow (step name) and Crew (role name) (F054, large); plain names for the ids of the working rules and of the rule packs (F216, F242: each needs a name map); the word Any for an empty port in the flow matrix (F121); the green note under Seal (F160: it warns about a sheet that cannot change, so it stays until the Seal step says it in another way); the other switches of News use other words than Setup / Me (F258, only the budget switch is aligned).
   The shared test helper `src/test/happened.ts` replaces the three copies of `openHappened`.
   Checks after this pass: `pnpm typecheck`, `pnpm lint`, `pnpm test` (2967), the end-to-end suite (151), the persona walks (7), all 131 scenes rendered with no page error. The CI scans (Semgrep, secrets, dependencies) pass on `d8e9ec1d`.
   The scheduled security gate of main failed since 2026-11-27. Fixed on 2026-12-04 (`198b779f`): overrides for `cross-spawn` and `dompurify`, `calamine` 0.39.0, three patch updates, an ignore entry for the unmaintained `chrono` that no target builds, and a gitleaks allowlist entry for `aria-keyshortcuts`. Both scan workflows pass on main after a manual start.
   How the run pages were walked with no cost: a read-only copy of `runs.sqlite` and `mirror.sqlite` of the installed app in a portable copy, fake agent programs first in `PATH`, a scratch `HOME`, no connection file.
8. Second pass on the open list, 2026-12-06 (after the release of v0.3.1, `232ddfdf`):
   - The CI scans ran on `232ddfdf` by a manual start: `security` (Semgrep, secrets, dependencies, report) and `compass-security` (osv) pass.
   - The follow-ups of item 7 are done. F054: Crew names an agent at work by its step, as the Flow card does (the Agents cards and Live); the role query of the live rows is gone. F216 and F242: Setup shows a plain name for the id of a working rule and of a rule pack, with the raw name as the fallback (`personal.setup.ruleNames`, `doctor.ext.components`); a new id shows raw until it gets a name there. F121: an empty port in the flow matrix says Any. F258: the Tell me when switches of News use the labels and the sources of Setup / Me; the review switch holds `review-draft` and `pr-checks`. F160: the note under Seal is neutral, not green; the text stays.
   - The spec change `update-plain-words` is open, with three renames that a requirement names: Keep them working and close on the question of a project close (`spec:shell-setup-rights#REQ-012`), the verdicts Approve, Ask for changes and Comment in the Submit review dialog and the agent review panel (`spec:ux-declutter#REQ-049`), and the view Finished of Flow (`spec:factory#REQ-027`, `spec:app-redesign#REQ-010`). The close guard of the app keeps Keep them working: that button keeps the window open. Package keeps its word: an expert page, owner decision of 2026-11-27. The change waits for its archive.
   - The 170 claims that the first verifiers judged taste or intended got a second verdict from four judges with the pictures and the code: 10 do, 3 for the owner, 157 skip (F135 from the lead: `main` and `HEAD` stay as version values, as on 2026-11-27). Nine of the ten are fixed: the columns of an impact page are cards and the count of more files reads as a count (F069, F073), Copy the digest (F072), the full name on hover on the Library map (F127), 0h for a zero in a time column (F183), the Folder box of Setup / Project (F211), one width for the tier buttons (F218), the chips of an answered question (F251), and the four buttons of the Sync card (F254). F193 (None for empty Labels and Reviewers) is not applied: the owner kept those labels on 2026-11-27. The verdicts are in the journal of workflow `wf_8ff2a62a-793`.
   - For the owner: a primary action for the Spec stage on Brief (F056), a real logo in place of the plain mark (F087), and the word Bricks (F130).
9. Owner decisions, 2026-12-06:
   - F056: a feature in the Spec stage with no agent shows Start an agent as the main button at the top right of Brief and Design. The other sections keep it in their empty state.
   - F087: the bare pages show the ship of the app icon as the app mark (`src/ui/atoms/app-mark.tsx`). It is a simple mark by the agent, not a brand logo.
   - F130: Network flows says Building blocks (fr Blocs, de Bausteine, es Bloques). The file `docs/flows/bricks.json` and the code names keep the word brick. No requirement names the word.
   - AI tools and connections says Not checked for a tool with no status command, as Models and rules does (`spec:provider-sign-in#REQ-004`).
   - The spec change `update-plain-words` is archived as `2026-12-06-update-plain-words`.
   - The blocked run Security scan findings stays with the owner, who stops and starts it in the app.
10. Last pass on the released 0.3.2 tree (`4c6f365f`), 2026-12-06:
   - Method: fresh pictures of the 131 screens, five screen reviewers by area and one reviewer of the 0.3.2 diff, then five judges. 40 claims: 21 skipped with a reason, 16 fixed, 3 for the owner.
   - Fixed in Crew: the table of each person has the Plan area and the words No, See and Change (`spec:shell-setup-rights#REQ-004`); the Spend alert names the agent by its step; one tile for the tokens of the month; Sessions and Spend say this computer.
   - Fixed in Flow: Design to code is not a second main button beside Start an agent; the error of Start an agent goes under the title row; the stop card says Finished features; the picture of the ticket page shows the ticket.
   - Fixed in Today, Library, Projects and Setup: No run on your tickets; a capital letter on the sentence of a tile with no source; names on a learning path; Get a project from the code host on Projects; Allow all on the permissions card of Setup.
   - `factory/runs/run-summary.tsx` is now used by three features and is listed in `SHARED_IN_FEATURE` of `src/ui/layers.test.ts` with its reason.
   - For the owner: the tour shows no picture though `spec:onboarding#REQ-002` asks for one; No test yet against Not covered, and Pass against Passing, for one state on two Library screens; Assignee on the List against Owner on the feature.
   - Owner decisions on the three points, 2026-12-06: the first step of the tour has a picture (`spec:onboarding#REQ-002`); What is tested says No test yet, Pass and Fail; the person of a ticket or a feature is the Owner, and a ticket with no person says No owner. The checks of a pull request keep Passing and Failing: they are checks of the code host.
   - After the release of v0.3.3 (`a071e1bd`): each step of the tour has a picture (`PICTURE` in `src/features/onboarding/tour.tsx`), so the app matches `spec:onboarding#REQ-002` on the six steps; the Spanish words for a ticket that an agent took or did not take are Tomado and Sin tomar. The menu bar panel has even spacing (`tray.tsx`: 16 px around, 12 px between, cards 60 px). What's new takes its notes from the changelog of the build (`update.rs`: `CHANGELOG`, `CHANGELOG_FR`), not from the text of the release page, which holds the install notes. A walk of the new build in a real window confirmed the tour, Flow / List and Library / What is tested. The release builds one macOS file for both chips (`release.yml`: `universal-apple-darwin`; `scripts/build-sidecar.ts` joins the two builds of the command line with `lipo`; a step checks both chips in the app). The owner chose it: the Intel file on an Apple chip made macOS warn. The build of the app for one chip reads the sidecar of that chip, so the script writes the file of each chip and the joined file. Released as v0.3.4 (`eb5ef584`): one `Shipyard_0.3.4_universal.dmg`, and the release run checked both chips. After the release: a new picture of each of the 131 scenes was compared with the committed one (no regression; 34 stale pictures refreshed, `f4a85fe5`). The owner chose changelogs in German and Spanish from 0.3.4: `CHANGELOG.de.md`, `CHANGELOG.es.md`, the rule in `AGENTS.md`, and a test that each changelog holds the section of the version with the same number of entries. All versions in What's new adds the older versions in English (`withOlder`). A launch of the released 0.3.4 build on scratch data showed a defect that no test saw (the mock has one short note): the rows of What's new shrank under their text, so the long notes ran over each other. The row has `shrink-0` now and the note is in regular weight; a local build shows it in a real window. A probe on the 131 scenes found no other row that is smaller than its content. Crew: the name column of a recipe is `w-40`, so a name of two words stays on one line. A second probe on the 131 scenes (control names, `alt`, size, clipped text) found no unnamed control and no image without `alt`. Controls are 44 px high by rule (`spec:app-redesign#REQ-026`); the text links that are narrower than 44 px stay. One real fault: the level select of a model tier (Setup / Models and rules) cut Default; it has `min-w-32` now. The four log lines with `truncate` and no title are screen-reader-only. GitHub token prefixes: the secret scan, the log and the MCP paste know `ghu_`, `ghs_` and `ghr_` too (be8ad39c). Vite 8.3.8 clears GHSA-p4f5-76q4-ffq7 (73f55394). Released as v0.3.6 (`39e4f6e5`; the release run needed three tries for runner capacity). A comparison of a sibling product found two gaps that were real and small. The assistant showed a live message box when its AI tool was installed but signed out, and the message failed after the send; `NoCli` now also lists each signed-out tool with a Sign in button and `useRunnersMissing` counts a signed-out tool as not ready (a tool that is not checked never blocks). A failed view logged nothing; `RouteError` now logs the cause, and its sentence still hides the router text. Not done, with a reason: a follow-up chip list parsed from the prose of a reply (a prose heuristic that needs the headings of each tool in four languages), a context menu on every ticket, spec and reference row, and an open-in-editor action (broader than a fix; a task of its own). The filter chips of `filter-bar.tsx` have `h-7` but the global rule of `tokens.css` gives each button `min-height: var(--control-h)`, so they are 44 px. Row menus: Open in the editor is in the menu of a reference, project, file, decision and spec, and the spec list rows have a menu (0b43a898); the full e2e (152) and the 7 persona walks pass on that commit. A second pass on a sibling product found one more real fault: a failed usage read on Crew / Spend showed the empty state (set a budget); it shows the error now. Left out with a reason: a notice for tasks over 5 days on the estimates (a product limit that needs the owner), the age of the last run on a quality tile (needs a date helper and props through each caller), a progress counter parsed from the log of a running check (a heuristic on tool output), a spend period and machine scope (needs a backend change). A third pass found the same fault in more places, and a failed read now shows its error (`ErrorNotice`, with a retry where the list can be read again) and not an empty state, a count of zero or a green None: the Today inbox and the project card, Working now, the feature page with its diff and spec, Library dashboards with their tiles, test plans, What is tested, Learn, and the request tree of Crew / Spend; left out with a reason: the role panels (`role-panels.tsx`, about 20 hooks that need a rewrite, not a one-line change), Activity, My work and the Library home chips (a zero hides its chip, so no wrong claim). A fourth pass: Activity and My work show the error when the runs or the tickets fail to load, not an empty list or three zeros; left out with a reason: the diff count in the feature side panel and chat (a failed read draws no count and no Show change link, so no wrong claim), the `useMyItems` hook (7 call sites), and the role panels (each panel has its own query and no shared helper).

## 0.3.8 (owner chose these three items)

- Retry button: `ErrorNotice` takes `onRetry`. The screens that name a failed read pass it.
- Failed reads: `useMyItemsState` exposes the error. Since you were away, Working now, Flow and the role panels name a failed read.
- Estimates: one notice and a filter chip for tasks over 5 days.
- Left out: Retry on `projects-page` (needs a new notice) and the `spend` role panel (its hook returns a total, not a query).

## Konvoy pass 4 (settings, onboarding, dashboards, charts)

- Fixed: a failed preference write reverts and shows a notice; Reset look; tile Move up and Move down; No tiles state; line chart text and hidden value list; Retry and a named failure on projects-page and the spend panel.
- Left for later: chart colour ramp and legend, a Not needed state for onboarding steps, top-N and sort on tiles, shortcut rebinding, delete a dashboard (needs a backend command), Reset look for theme and density.

- Pass 5: chart colour ramp and legend in the spend chart; one notice on the project page. Left for later: onboarding Not needed (needs a Rust prefs field, waiting for the owner), top-N and sort on tiles, shortcut rebinding, delete a dashboard (backend command).
