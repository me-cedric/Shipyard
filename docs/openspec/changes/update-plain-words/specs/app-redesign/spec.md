# Spec: app-redesign (delta of update-plain-words)

## Purpose

Status: Draft
Owner: Cédric Meyer
Created: 2026-12-06
Change: `change:update-plain-words`

### Goal

The fourth view of Flow has the name Finished.

### Why

`factory` REQ-027 gives the view its new name. This requirement names the same four views.

### Users And Scenarios

- PM: reads Flow, List, Finished and Health on the switch of Flow.

### Requirements

- REQ-010: Flow SHALL show each feature once, in one of five stages: Idea, Spec, Build, Review, Ready. Each run state of the engine SHALL map to one stage and, when it applies, to one mark: needs you, blocked or stopped. Flow SHALL have four views: Flow, List, Finished and Health.

### Non-Goals

- A change of the stages or of the marks.

### Acceptance Criteria

- [x] The switch of Flow shows Flow, List, Finished and Health.

### Existing References

- Existing code/docs/specs: `specs/app-redesign` REQ-010, `specs/factory` REQ-027.
- Supersedes or extends: `spec:app-redesign#REQ-010`.

## MODIFIED Requirements

### Requirement: REQ-010 Five stages

Flow SHALL show each feature once in one of the stages Idea, Spec, Build, Review and Ready, SHALL map each run state to a stage and a mark, and SHALL have the views Flow, List, Finished and Health.

Screen: SCR-006

#### Scenario: A blocked run

- GIVEN a feature whose run is in the state Blocked
- WHEN the person opens Flow
- THEN the feature shows once, in Build, with the mark blocked
