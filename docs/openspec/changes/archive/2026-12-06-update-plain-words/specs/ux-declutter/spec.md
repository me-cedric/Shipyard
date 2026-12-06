# Spec: ux-declutter (delta of update-plain-words)

## Purpose

Status: Draft
Owner: Cédric Meyer
Created: 2026-12-06
Change: `change:update-plain-words`

### Goal

The Submit review dialog and the review panel of a pull request use the same three verdict words in the same order.

### Why

The dialog says Request changes and the panel says Ask for changes. A person reads two actions where there is one.

### Users And Scenarios

- Developer: writes two comments on lines, clicks Submit review and picks Ask for changes, the word that the review panel shows.

### Requirements

- REQ-049: A person SHALL add a comment to a line of the new file on the Files changed tab with a button in the line gutter. The button SHALL show on the row that is hovered or current, not on every row; the diff is one tab stop and the arrow keys move the current row. The comment SHALL join a pending review kept on this computer. The page SHALL show the number of pending comments with Submit review and Discard. Submit review SHALL post all of them with one verdict: Approve, Ask for changes or Comment, in this order and with the words of the review panel. A person SHALL also post one comment at once. Comments are on the new side of the diff only. A single comment is posted as a one-comment review. Cancel asks when the box has text. A partial result clears what was sent and keeps the rest.

### Non-Goals

- A change of what a verdict does on the code host.
- A change of the default verdict of the dialog.

### Acceptance Criteria

- [x] The Submit review dialog shows Approve, Ask for changes and Comment, in this order.
- [x] The dialog and the review panel show the same word for each verdict in each of the four languages.

### Existing References

- Existing code/docs/specs: `specs/ux-declutter` REQ-049, `specs/code` REQ-021.
- Supersedes or extends: `spec:ux-declutter#REQ-049`.

## MODIFIED Requirements

### Requirement: REQ-049 Inline comments

A person SHALL add a comment to a line of the new file on the Files changed tab with a button in the line gutter. The comment SHALL join a pending review kept on this computer. The page SHALL show the number of pending comments with Submit review and Discard. Submit review SHALL post all of them with one verdict: Approve, Ask for changes or Comment, in this order and with the words of the review panel. A person SHALL also post one comment at once.

#### Scenario: Inline comments

- GIVEN two pending comments on two lines
- WHEN the person clicks Submit review and picks Comment
- THEN the forge receives one review with both comments and the pending list is empty

#### Scenario: Verdict words

- GIVEN a pull request with one pending comment
- WHEN the person clicks Submit review
- THEN the dialog shows Approve, Ask for changes and Comment, in this order

#### Scenario: Gutter button
- GIVEN the Files changed tab
- WHEN a row is hovered or current
- THEN the gutter button shows on that row only
- AND the diff is one tab stop and the arrow keys move the current row

#### Scenario: Comment sides and single post
- GIVEN a diff
- WHEN a person comments
- THEN comments are on the new side only
- AND a single comment is posted as a one-comment review
- AND Cancel asks when the box has text

#### Scenario: Partial result
- GIVEN a submit that the forge accepts in part
- WHEN the result returns
- THEN the page clears what was sent and keeps the rest
