## 1. Schema And Types

- [x] 1.1 Replace active PocketBase schema definitions for exams/questions with simulation sessions/questions.
- [x] 1.2 Update TypeScript collection names, records, and data access helpers for dynamic simulations.
- [x] 1.3 Update schema documentation to describe the simulation-based data model.

## 2. Student Flow

- [x] 2.1 Replace the student exam list with a dynamic simulation entry point.
- [x] 2.2 Generate a new simulation session from the required bank categories when the student starts.
- [x] 2.3 Update the taking screen to load, autosave, monitor, and submit by simulation session.

## 3. Teacher Flow

- [x] 3.1 Remove teacher exam creation/editing links and screens from active navigation.
- [x] 3.2 Replace exam-scoped submission list with teacher-owned simulation submissions.
- [x] 3.3 Update the submission report to read simulation sessions, questions, answers, events, snapshots, and notes.

## 4. Tests And Validation

- [x] 4.1 Update Playwright fixtures for simulation sessions/questions.
- [x] 4.2 Update e2e coverage for dynamic simulation start, submit, and teacher review.
- [x] 4.3 Run schema, lint, build, e2e, and OpenSpec validation.
