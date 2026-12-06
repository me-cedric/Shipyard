# Spec: shell-setup-rights (delta of update-plain-words)

## Purpose

Status: Draft
Owner: Cédric Meyer
Created: 2026-12-06
Change: `change:update-plain-words`

### Goal

Each button of the close question says what it does to the project.

### Why

Keep them working closes the project, and its text does not say so. A person cannot tell it from Cancel.

### Users And Scenarios

- PM: closes a project while two agents work, and reads on each button whether the project closes.

### Requirements

- REQ-012: When a person closes a project while agents work, the app SHALL ask with Cancel, Stop them and close, and Keep them working and close. Keep them working and close SHALL let the runs go on with no project open.

### Non-Goals

- A change of what each button does.

### Acceptance Criteria

- [x] The close question shows Cancel, Stop them and close, and Keep them working and close.
- [x] Keep them working and close closes the project and the runs go on.

### Existing References

- Existing code/docs/specs: `specs/shell-setup-rights` REQ-012.
- Supersedes or extends: `spec:shell-setup-rights#REQ-012`.

## MODIFIED Requirements

### Requirement: REQ-012 Ask before a project closes

When a person closes a project while agents work, the app SHALL ask with Cancel, Stop them and close, and Keep them working and close. Keep them working and close SHALL let the runs go on with no project open.

Design control: F46

Screen: SCR-096

#### Scenario: Stop them

- GIVEN 2 agents work
- WHEN the person closes the project and selects Stop them and close
- THEN the runs stop and the project closes

#### Scenario: Keep them

- GIVEN 2 agents work
- WHEN the person selects Keep them working and close
- THEN the project closes and the runs go on
