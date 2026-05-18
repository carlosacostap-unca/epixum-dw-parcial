# PocketBase schema

This project expects PocketBase to be the source of truth for authentication, question banks, dynamic simulation sessions, answers, and integrity evidence.

## Environment

- `NEXT_PUBLIC_POCKETBASE_URL`: public PocketBase URL used by browser-side authentication and user-permitted operations.
- `POCKETBASE_URL`: server-side PocketBase URL.
- `POCKETBASE_ADMIN_EMAIL`: server-only administrative email for development tooling and server-side simulation generation.
- `POCKETBASE_ADMIN_PASSWORD`: server-only administrative password for development tooling and server-side simulation generation.

Admin credentials must never be exposed in browser code.

## Existing auth collection: `users`

The existing `users` auth collection is expected to include:

- `email`
- `name`
- `firstName`
- `lastName`
- `role`: one of `admin`, `docente`, `estudiante`

Google OAuth must be enabled for this auth collection. Users are expected to be pre-registered with the correct role before using the application.

## Required collections

### `question_categories`

Stores teacher-owned categories for reusable question bank content.

- `name` text, required
- `teacher` relation to `users`, required

### `question_bank_questions`

Stores reusable teacher-owned questions and model solutions.

- `teacher` relation to `users`, required
- `category` relation to `question_categories`, required
- `type` select: `Para desarrollar`, `Multiple choice`, required
- `prompt` editor, required
- `solution` editor, required

Students must not read question bank records directly because solutions live here.

### `simulation_sessions`

Stores a student's dynamic simulation attempt. This replaces the former `exams` entity for active application flows.

- `teacher` relation to `users`, required
- `student` relation to `users`, required
- `title` text, required
- `startedAt` date, required
- `submittedAt` date
- `submissionMode` select: `manual`, `automatic`
- `status` select: `active`, `submitted`, required
- `riskLevel` select: `low`, `medium`, `high`
- `cameraMonitoring` bool
- `typingAnalysis` bool
- `questionOrder` select: `fixed`, `randomized`, required

### `simulation_questions`

Stores session-owned snapshots of questions selected from the bank.

- `session` relation to `simulation_sessions`, required
- `bankQuestion` relation to `question_bank_questions`, required
- `prompt` editor, required
- `type` select: `Para desarrollar`, `Multiple choice`, required
- `categoryName` text, required
- `order` number, required

Students read the snapshot fields, not the bank question solution.

### `simulation_answers`

Stores text answers for a dynamic simulation.

- `session` relation to `simulation_sessions`, required
- `question` relation to `simulation_questions`, required
- `answerText` editor
- `savedAt` date, required

### `integrity_events`

Stores append-only integrity events.

- `session` relation to `simulation_sessions`, required
- `type` select: `camera_available`, `camera_denied`, `camera_unavailable`, `visibility_lost`, `visibility_restored`, `paste_attempt`, `typing_anomaly`
- `severity` select: `low`, `medium`, `high`
- `occurredAt` date, required
- `metadata` json

### `camera_snapshots`

Stores camera snapshots when camera monitoring is enabled.

- `session` relation to `simulation_sessions`, required
- `student` relation to `users`, required
- `capturedAt` date, required
- `image` file, required

### `teacher_review_notes`

Stores teacher notes on a submission.

- `session` relation to `simulation_sessions`, required
- `teacher` relation to `users`, required
- `note` editor, required
- `reviewedAt` date, required

### `ai_preevaluations`

Stores AI-generated advisory preevaluations for submitted simulation sessions.

- `session` relation to `simulation_sessions`, required
- `teacher` relation to `users`, required
- `model` text, required
- `suggestedScore` number, 0 to 10
- `summary` editor, required
- `strengths` json
- `improvements` json
- `questionObservations` json
- `suggestedFollowUp` editor, required
- `warnings` json
- `raw` json
- `generatedAt` date, required

Students must not read AI preevaluations. Teachers can read only preevaluations for their own sessions.

## Removed collections

The active schema removes the partial/exam entity and its dependent records:

- `exams`
- `exam_questions`
- `exam_sessions`
- `exam_answers`
