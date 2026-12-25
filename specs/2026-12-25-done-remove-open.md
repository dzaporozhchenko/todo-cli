# Spec: Mark items done, remove items, list open items

ID: SPEC-2026-12-25-done-remove-open · Status: draft · Supersedes: none

## Problem
The tool can only add and list items. A user can't record that something is finished, delete an item, or see only what is left, so the list grows and becomes less useful.

## Goals
- A user can mark an item as done and see its state in the list.
- A user can delete an item without affecting the ids of the others.
- A user can list only the items that aren't done.
- Existing to-do files keep working without conversion.

## Non-goals
- Marking a done item as not done again.
- Handling several ids in one command.
- Confirmation before removal, or restoring a removed item.
- Listing only done items, sorting, or completion dates.
- Changing how `todo add` assigns ids.

## User stories
- US-1: As a user, I want to mark an item as done, so that I can see what is finished. → AC-1, AC-2, AC-3, AC-4
- US-2: As a user, I want to remove an item, so that the list holds only what matters. → AC-5
- US-3: As a user, I want to list only open items, so that I see what is left. → AC-6
- US-4: As a user, I want a clear error for a wrong id, so that a typo never changes my list. → AC-7, AC-8, AC-9

## Acceptance criteria
In the checks, `todo` stands for `node src/cli.js`, with `TODO_FILE` pointing to a test file.

- AC-1: WHEN the user runs `todo done <id>` with the id of an existing item, the system SHALL store that item as done, leave every other item and the item order unchanged, and exit with code 0. (check: with items 1 and 2, run `todo done 1`; `todo list` shows `[x]` for 1 and `[ ]` for 2)
- AC-2: WHEN the user runs `todo list`, the system SHALL print every item in stored order, one per line, as `<id>. [x] <title>` if it is done and `<id>. [ ] <title>` if it is not. (check: a new item "Buy milk" in an empty list prints exactly `1. [ ] Buy milk`)
- AC-3: The system SHALL treat an item without the `done` field as not done. (check: with the file `[{"id":1,"title":"Buy milk"}]`, both `todo list` and `todo list --open` print `1. [ ] Buy milk`)
- AC-4: WHEN the user runs `todo done <id>` for an item that is already done, the system SHALL exit with code 0 and leave the file content unchanged. (check: run it twice; the file is byte-identical after the first and second run, and the second exit code is 0)
- AC-5: WHEN the user runs `todo remove <id>` with the id of an existing item, whether done or not, the system SHALL delete that item, keep the ids, titles, states and order of all other items, and exit with code 0. (check: with items 1, 2 and 3, run `todo remove 2`; `todo list` shows items 1 and 3)
- AC-6: WHEN the user runs `todo list --open`, the system SHALL print only the items that aren't done, in stored order and in the line format of AC-2. (check: with item 1 done and item 2 not done, only the line for item 2 appears)
- AC-7: IF the id given to `todo done` or `todo remove` is not exactly the id of an existing item as `todo list` prints it, THEN the system SHALL print `No item with id <id>` to stderr, with `<id>` as the user typed it, print nothing to stdout, and exit with code 1. (check: with only item 1, run both commands with `99`, `abc`, `0`, `-1`, `1.5`, `1abc` and `01`)
- AC-8: IF a command fails as described in AC-7 or AC-9, THEN the system SHALL leave the to-do file unchanged, and SHALL NOT create it if it doesn't exist. (check: compare the file bytes before and after; repeat with no file and confirm that none appears)
- AC-9: IF `todo done` or `todo remove` is run with no id or with more than one argument, THEN the system SHALL print the usage message to stderr and exit with code 1. (check: `todo done`, `todo remove` and `todo remove 1 2`)
- AC-10: The usage message SHALL name `todo add <title>`, `todo list [--open]`, `todo done <id>` and `todo remove <id>`. (check: run `todo` without a command and read stderr)

## Request coverage
| Requirement, as stated in the request | Criteria |
| :- | :- |
| "'todo done <id>' marks an item as done" | AC-1 |
| "'todo list' shows '[x]' or '[ ]' before the title: '1. [ ] Buy milk'" | AC-2 |
| "items without the new field count as not done" | AC-3 |
| "marking a done item again succeeds and changes nothing" | AC-4 |
| "'todo remove <id>' deletes an item; other items keep their ids" | AC-5 |
| "'todo list --open' shows only items that aren't done" | AC-6 |
| "For 'done' and 'remove', an unknown or invalid id prints 'No item with id <id>' to stderr, exits with code 1" | AC-7 |
| "and leaves the file unchanged" | AC-8 |
| "choose the simplest option for anything else" | AC-9, AC-10, and the accepted edge cases below |

## Edge cases
- The to-do file is missing or holds no items: `done` and `remove` report an unknown id → AC-7, AC-8. Both `list` forms print nothing and exit with code 0, as `todo list` does today → accepted, no special message.
- No open items are left: `todo list --open` prints nothing and exits with code 0 → AC-6.
- The last remaining item is removed: the list is then empty → AC-5.
- The item with the highest id is removed: the next added item gets that id again, because `todo add` uses the highest existing id plus one → accepted, not handled.
- `done` or `remove` without an id, or with several → AC-9.
- `todo list` with any other extra argument: it is ignored, as today → accepted, not handled.
- Two commands run at the same time: the last write wins, as with `todo add` today → accepted, not handled.
- The file is not valid JSON or can't be read or written: the command fails as `todo add` and `todo list` do today → accepted, not handled.

## Quality requirements
- Performance: none; the request sets no target.
- Security: no new access; the commands use the same local file as today.
- Accessibility: state is shown as text (`[x]` or `[ ]`), not by color → AC-2.
- Compatibility: Node.js 20 or later and no dependencies, as today.

## Interactions and contracts
The only contract is the to-do file, a JSON array of items:

| Field | Type | Meaning |
| :- | :- | :- |
| `id` | positive integer | Unchanged |
| `title` | string | Unchanged |
| `done` | boolean, optional | New. `true` means done; `false` or missing means not done |

`todo add` keeps its current behavior, so new items have no `done` field. Successful `done` and `remove` commands print nothing, like `todo add`.

## Untrusted input
The id argument and the stored titles come from the user. Both are treated as data: compared or printed, never executed.

## Open questions
none
