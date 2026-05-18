## Context

The project is a newly created Next.js application. The target product is an online exam platform for teachers who must evaluate students remotely and need stronger integrity controls than a plain form submission can provide.

The main stakeholders are teachers, students, and administrators responsible for deploying the backend. Teachers need to create exams and review submissions. Students need a clear, stable exam-taking experience. The system must use Google login and PocketBase for authentication and persistence. PocketBase may run on a VPS controlled by the user.

Integrity monitoring must be treated as evidence collection and risk scoring, not as an automatic cheating verdict. Browser signals can indicate suspicious behavior, but they cannot prove intent or fully prevent use of external devices.

## Goals / Non-Goals

**Goals:**

- Provide role-aware Google authentication for teachers and students.
- Let teachers create, publish, and review online exams.
- Let registered students with the student role take published exams during their scheduled start/end window with autosaved answers and final submission.
- Capture integrity signals during the exam: focus changes, visibility changes, camera permission/status, student presence, camera snapshots every 10 minutes when camera monitoring is enabled, paste attempts, and typing speed anomalies.
- Store exam content, submissions, answers, camera snapshots, integrity events, and report data in PocketBase.
- Provide teacher dashboard and report views that highlight risk signals while preserving access to the raw evidence.
- Keep the first implementation suitable for a course project while leaving room for stricter proctoring later.

**Non-Goals:**

- Payment, billing, ecommerce, or subscription flows.
- Fully automated misconduct decisions.
- Automatic grading or scoring of student answers in the first version.
- Biometric identity verification as a first version.
- Lockdown browser behavior that depends on native desktop software.
- Real-time video recording storage unless explicitly added later.
- A production-ready PocketBase MCP server implementation in the initial app build; this change defines the integration expectation and data contract.

## Decisions

1. Use Next.js App Router for the application shell and role-based pages.

   Rationale: The project already uses Next.js and the App Router. The application can be organized into teacher routes, student routes, and shared authentication pages while keeping server/client boundaries explicit.

   Alternatives considered: A separate SPA with a standalone API was unnecessary for the current scope and would add deployment complexity.

2. Use PocketBase as the backend of record.

   Rationale: PocketBase provides authentication, collections, file support, realtime APIs, and a lightweight admin UI that fits a VPS deployment. It is enough for exams, submissions, integrity events, and Google OAuth.

   Alternatives considered: A custom database and API would offer more control but would slow down the first version.

3. Use Google OAuth through PocketBase.

   Rationale: PocketBase can broker OAuth and keep the application from handling provider credentials directly. Teachers and students are expected to already exist in PocketBase with their respective roles, so the app reads role metadata instead of inferring role from Google account alone.

   Alternatives considered: Email/password login is simpler, but the user requested Google accounts.

4. Store integrity monitoring as append-only events.

   Rationale: Events preserve reviewable evidence and allow dashboards or reports to recalculate risk summaries. Each event should include type, timestamp, severity, metadata, and the related submission/session.

   Alternatives considered: Storing only one risk score would be simpler but would hide the reason behind the score.

5. Compute a visible risk summary from deterministic rules first.

   Rationale: Initial rules such as focus loss count, total time away, camera unavailable, paste attempt, and text entry speed are easier to explain to teachers and students. They also avoid opaque AI-based accusations.

   Alternatives considered: LLM-based grading or fraud detection may be useful later, but it introduces cost, privacy, and explainability concerns.

6. Keep exam content and answer formats simple in the first version.

   Rationale: The first product should support teacher-created questions and student text answers only. More complex question types can be added after the core workflow and integrity events are stable.

   Alternatives considered: Multiple-choice, file upload, rubric scoring, and random question pools are useful but increase scope.

7. Use scheduled start and end timestamps for exam availability.

   Rationale: Teachers need to define when a virtual exam opens and closes. A start/end window is clear for students and simpler than combining windows with per-student duration rules in the first version.

   Alternatives considered: A duration timer can be added later if teachers need each student to receive the same elapsed time after starting.

8. Auto-submit active sessions at the scheduled end timestamp.

   Rationale: The exam window should close consistently for all students. Since answers are autosaved, the application can submit the latest saved work when the end timestamp arrives.

   Alternatives considered: Blocking edits while requiring manual submit can leave students in an ambiguous state if they miss the deadline.

9. Use configurable question order per exam.

   Rationale: Teachers may want predictable ordering for some exams and randomized ordering for others. Fixed order should be the default because it is easiest to review.

   Alternatives considered: Always randomizing can make review harder, while always fixed offers less variation between students.

10. Store camera snapshots when camera monitoring is enabled.

   Rationale: Snapshots every 10 minutes give teachers reviewable evidence beyond a simple camera-active flag while avoiding the storage and privacy cost of continuous video recording.

   Alternatives considered: Status-only camera events are lighter but less useful for review. Continuous video would be more complete but is out of scope for the first version.

11. Use a simple monitoring notice before starting monitored exams.

   Rationale: The first version should clearly inform students that monitoring signals and camera snapshots may be recorded without adding a long consent workflow.

   Alternatives considered: A checklist with stored explicit consent is stronger legally and pedagogically, but it is heavier than needed for the first version.

12. Define a PocketBase MCP integration as a development support path.

   Rationale: The user wants an MCP connected to the VPS PocketBase instance. This change should specify the intended capability: inspect schema, validate collections, and optionally seed/read development data. The MCP should not expose unsafe destructive operations by default.

   Alternatives considered: Direct manual PocketBase admin configuration is faster initially but less repeatable for agent-driven development.

13. Read PocketBase connection settings from `.env.local`.

   Rationale: The PocketBase URL and administrative credentials are already provided locally through `NEXT_PUBLIC_POCKETBASE_URL`, `POCKETBASE_URL`, `POCKETBASE_ADMIN_EMAIL`, and `POCKETBASE_ADMIN_PASSWORD`. The public URL may be used by browser-side PocketBase clients for Google OAuth and user-permitted operations. Administrative credentials must remain server-side and must not be exposed to browser bundles.

   Alternatives considered: Hardcoding the VPS URL or credentials would be unsafe and harder to change across environments.

## Risks / Trade-offs

- Browser monitoring can be bypassed with external devices or another person nearby -> Present integrity results as risk signals for teacher review, not proof.
- Direct browser access to PocketBase depends on correct PocketBase collection rules -> Treat rules as part of the security boundary and validate that students and teachers can only access permitted records.
- Camera access may fail because of browser permissions, hardware issues, or privacy settings -> Require clear pre-checks and record camera status events.
- Camera snapshots increase privacy sensitivity and storage usage -> Capture snapshots every 10 minutes only for exams where camera monitoring is enabled and make this explicit before the exam starts.
- Constant monitoring can create privacy concerns -> Show consent text before exam start and collect only the minimum required event data in the first version.
- Focus and clipboard APIs vary across browsers -> Design monitoring as best-effort and record unavailable capabilities explicitly.
- Realtime autosave can produce many writes -> Debounce answer saves and store integrity events in batches where possible.
- PocketBase role configuration can drift from the app assumptions -> Document required collections and expose validation through the future MCP.
- Forcing PostCSS overrides in the project can diverge from Next's declared dependency -> Keep the override pinned and re-evaluate when Next updates its dependency.

## Migration Plan

1. Replace the starter page with an authenticated application shell.
2. Configure PocketBase URL and OAuth settings through environment variables.
3. Create the PocketBase collections for users, exams, questions, exam sessions, answers, camera snapshots, integrity events, and reports.
4. Implement teacher workflows before student exam execution.
5. Implement student exam execution with autosave.
6. Add integrity monitoring progressively, starting with non-invasive browser events and camera status.
7. Add dashboard and report views after submissions and events are stored.
8. Add MCP support using the PocketBase settings provided through the local environment.

Rollback strategy: keep the starter project under version control and implement each capability behind routes that can be removed independently. If PocketBase is unavailable, the app should fail closed for authenticated areas and show a clear backend configuration error in development.

## Open Questions

- None for the initial product scope.
