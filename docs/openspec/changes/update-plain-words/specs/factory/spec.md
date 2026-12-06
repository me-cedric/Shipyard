# Spec: factory (delta of update-plain-words)

## Purpose

Status: Draft
Owner: Cédric Meyer
Created: 2026-12-06
Change: `change:update-plain-words`

### Goal

The view of Flow that lists the ended features has the name Finished.

### Why

The view had the name Done, and its filter has the run state Done. One word named the view and one of its filters.

### Users And Scenarios

- PM: opens Finished and filters the list by the end state Done.

### Requirements

- REQ-027: Flow SHALL show each feature once in one of the stages Idea, Spec, Build, Review and Ready, each with a count, and SHALL have the views Flow, List, Finished and Health. The view SHALL have one primary action. Each feature SHALL sit in the stage that REQ-038 gives. Finished SHALL list every ended feature, newest end first.

### Non-Goals

- A new name for the run state `Done`.
- A change of the address of the view.

### Acceptance Criteria

- [x] The switch of Flow shows Flow, List, Finished and Health.
- [x] The filter of Finished keeps the end states Merged, Done, Failed and Cancelled.

### Existing References

- Existing code/docs/specs: `specs/factory` REQ-027, `specs/app-redesign` REQ-010.
- Supersedes or extends: `spec:factory#REQ-027`.

## MODIFIED Requirements

### Requirement: REQ-027 Runs view

Flow SHALL show each feature once in one of the stages Idea, Spec, Build, Review and Ready, each with a count, and SHALL have the views Flow, List, Finished and Health. The view SHALL have one primary action. Each feature SHALL sit in the stage that REQ-038 gives. Finished SHALL list every ended feature, newest end first.

Screen: SCR-006

#### Scenario: Needs you lane
- GIVEN a feature whose run is in `WaitingForAnswer`
- WHEN the person opens Flow
- THEN the feature shows once, in its stage, with the mark needs you

#### Scenario: Empty lane
- GIVEN a filter that hides every card of a stage
- WHEN the person opens Flow
- THEN the stage shows as an empty column with the count 0

#### Scenario: One card for one feature
- GIVEN a feature with a ticket, a spec change and a run in `Working`
- WHEN the person opens Flow
- THEN the feature shows once, in Build

#### Scenario: Ended run
- GIVEN a feature whose run is in `Done`
- WHEN the person opens the view Finished
- THEN the feature shows in the list

#### Scenario: Failed run
- GIVEN the latest run of a ticket is in `Failed`
- WHEN the person opens Flow
- THEN the feature shows in Build with the mark stopped, and its menu starts the run again
- AND the run shows in Finished
