# Plan: Mark items done, remove items, list open items

Date: 2026-12-25 · Mode: multi · Status: approved 2026-12-25
Spec: `specs/2026-12-25-done-remove-open.md` · Notes: none

Order: S1 → S2 → S3. All three steps edit `src/cli.js`, so they must not run at the same time.

## Acceptance criteria
The full text of each criterion, including its check, is in the spec. In the checks, `todo` stands for `node src/cli.js`, with `TODO_FILE` pointing to a test file.

- AC-1: WHEN the user runs `todo done <id>` with the id of an existing item, the system SHALL store that item as done, leave every other item and the item order unchanged, and exit with code 0.
- AC-2: WHEN the user runs `todo list`, the system SHALL print every item in stored order, one per line, as `<id>. [x] <title>` if it is done and `<id>. [ ] <title>` if it is not.
- AC-3: The system SHALL treat an item without the `done` field as not done.
- AC-4: WHEN the user runs `todo done <id>` for an item that is already done, the system SHALL exit with code 0 and leave the file content unchanged.
- AC-5: WHEN the user runs `todo remove <id>` with the id of an existing item, whether done or not, the system SHALL delete that item, keep the ids, titles, states and order of all other items, and exit with code 0.
- AC-6: WHEN the user runs `todo list --open`, the system SHALL print only the items that aren't done, in stored order and in the line format of AC-2.
- AC-7: IF the id given to `todo done` or `todo remove` is not exactly the id of an existing item as `todo list` prints it, THEN the system SHALL print `No item with id <id>` to stderr, with `<id>` as the user typed it, print nothing to stdout, and exit with code 1.
- AC-8: IF a command fails as described in AC-7 or AC-9, THEN the system SHALL leave the to-do file unchanged, and SHALL NOT create it if it doesn't exist.
- AC-9: IF `todo done` or `todo remove` is run with no id or with more than one argument, THEN the system SHALL print the usage message to stderr and exit with code 1.
- AC-10: The usage message SHALL name `todo add <title>`, `todo list [--open]`, `todo done <id>` and `todo remove <id>`.

## Out of scope
- Everything under Non-goals in the spec, including any change to how `todo add` assigns ids.
- The edge cases the spec marks as "accepted, not handled".
- Changes to `src/store.js` and `package.json`: neither needs any.

## Where to look
| Place | Why |
| :- | :- |
| `src/todos.js:1` | `add` is the pattern: a pure function that returns a new array |
| `src/cli.js:8` | Command dispatch, list output and usage message |
| `src/store.js:3` | `load` returns `[]` for a missing file; only `save` creates it |
| `test/todos.test.js:1` | Test style: `node:test` with `node:assert/strict` |

## Constraints
- `src/todos.js` holds pure functions and never touches files (`CLAUDE.md`) → S1, S2, S3
- In `src/`, only `src/store.js` accesses the file system; `src/cli.js` uses `load` and `save` (`CLAUDE.md`). Assumption: tests may use `node:fs` for temporary files → S1, S2, S3
- No dependencies (`CLAUDE.md`). The unit-testing skill's examples use Vitest; use `node:test` instead → S1, S2, S3
- Match ids by comparing `String(item.id)` with the typed text. Don't use `Number` or `parseInt`: they would accept `01` or `1abc` → S1, S2
- Successful `done` and `remove` print nothing (spec, Interactions and contracts) → S1, S2

## Steps

### S1. `done` command
- **Files:** `src/todos.js`, `src/cli.js`, `test/todos.test.js`, `test/cli.test.js` (new)
- **Do:**
  - In `src/todos.js`, export `findByTypedId(items, typedId)`, which returns the item whose `String(item.id) === typedId`, or `undefined`.
  - In `src/todos.js`, export `markDone(items, id)`, which returns a new array where the item with that numeric id is `{ ...item, done: true }`. It keeps the order and doesn't mutate its input.
  - In `src/cli.js`, add a `done` branch that runs only when `args.length === 1`. Load the items and find the item. If there is none, print `No item with id <typed id>` to stderr and set `process.exitCode = 1`. If it is already done, do nothing: don't call `save`, because rewriting could change the file's formatting. Otherwise save the result of `markDone`.
  - Any other argument count falls through to the existing usage branch. Add `todo done <id>` to the usage message.
  - Change the `list` output to `<id>. [x] <title>` or `<id>. [ ] <title>`. A missing or `false` `done` gives `[ ]`.
  - Create `test/cli.test.js` with a small local helper that runs `src/cli.js` through `spawnSync(process.execPath, …)`, with `TODO_FILE` in a new temporary directory. Remove the directory after each test. S2 and S3 reuse this helper.
  - Test there: AC-1, AC-2, and AC-3 for `todo list`; AC-4, including a fixture file with indented JSON that stays byte-identical; AC-7 with all seven ids from the spec; AC-9 with no id and with two; AC-8 for both kinds of failure, with a file and without one.
  - In `test/todos.test.js`, test that `markDone` changes only the chosen item and doesn't mutate its input.
- **Skills:** `engineering-paved-path:unit-testing`
- **Depends on:** none
- **Covers:** AC-1, AC-2, AC-3 (`todo list`), AC-4, AC-7, AC-8 and AC-9 (`done`), AC-10 (`done`)
- **Done when:** `todo done 1` on items 1 and 2 makes `todo list` show `[x]` for 1 and `[ ]` for 2, and every listed test passes
- **Check:** `npm test`

### S2. `remove` command
- **Files:** `src/todos.js`, `src/cli.js`, `test/todos.test.js`, `test/cli.test.js`
- **Do:**
  - In `src/todos.js`, export `remove(items, id)`, which returns a new array without the item with that numeric id. All other items stay as they are.
  - In `src/cli.js`, add a `remove` branch that runs only when `args.length === 1`. Use `findByTypedId` from S1 and the same not-found behavior as `done`; share that code rather than copying it. If the item exists, save the result of `remove`.
  - Add `todo remove <id>` to the usage message.
  - In `test/cli.test.js`, test AC-5 by removing item 2 of 3, a done item, and the last remaining item (the file then holds `[]`). Test AC-7, AC-8 and AC-9 for `remove` with the same cases as in S1.
  - In `test/todos.test.js`, test that `remove` keeps the other items' ids, states and order.
- **Skills:** `engineering-paved-path:unit-testing`
- **Depends on:** S1 (same files, `findByTypedId`, test helper)
- **Covers:** AC-5, AC-7, AC-8 and AC-9 (`remove`), AC-10 (`remove`)
- **Done when:** `todo remove 2` on items 1, 2 and 3 leaves 1 and 3 with their ids and states, and every listed test passes
- **Check:** `npm test`

### S3. `list --open` command
- **Files:** `src/todos.js`, `src/cli.js`, `test/todos.test.js`, `test/cli.test.js`
- **Do:**
  - In `src/todos.js`, export `openItems(items)`, which returns the items that aren't done, in stored order.
  - In `src/cli.js`, make `list` print `openItems(…)` when `args.includes('--open')`, and all items otherwise. Both forms use the line format from S1. Other extra arguments are still ignored.
  - Change `todo list` in the usage message to `todo list [--open]`. The final message is `Usage: todo add <title> | todo list [--open] | todo done <id> | todo remove <id>`.
  - In `test/cli.test.js`, test AC-6 with item 1 done and item 2 open; AC-3 for `todo list --open`; no open items left (no output, exit code 0); and AC-10 by running without a command and checking that stderr names all four forms.
  - In `test/todos.test.js`, test that `openItems` keeps items with `done` missing or `false`.
- **Skills:** `engineering-paved-path:unit-testing`
- **Depends on:** S2 (same files; completes the usage message)
- **Covers:** AC-3 (`todo list --open`), AC-6, AC-10
- **Done when:** with item 1 done and item 2 open, `todo list --open` prints only the line for item 2, and every listed test passes
- **Check:** `npm test`

## Tests
| Test | Proves |
| :- | :- |
| `test/cli.test.js` (new), added in S1 | AC-1, AC-2, AC-3 (`list`), AC-4, AC-7 to AC-9 (`done`) |
| `test/cli.test.js`, extended in S2 | AC-5, AC-7 to AC-9 (`remove`) |
| `test/cli.test.js`, extended in S3 | AC-3 (`list --open`), AC-6, AC-10 |
| `test/todos.test.js`, extended in S1, S2 and S3 | The pure functions behind AC-1, AC-5 and AC-6 |

## Checks
```checks
unit: npm test
```

## For reviewers
- **Architecture:** `src/todos.js` stays free of I/O, and `src/cli.js` reaches the file only through `src/store.js`. The not-found handling exists once.
- **Security:** the typed id is only compared and printed, never evaluated. Every failure path ends without calling `save`.

## Open questions
- The spec's status is still `draft`. Default: use it as written.
- `README.md` shows only `add` and `list`, and the spec doesn't ask for an update. Default: leave it unchanged.
