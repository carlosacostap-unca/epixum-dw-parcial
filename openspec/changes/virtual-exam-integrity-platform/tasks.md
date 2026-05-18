## 1. Project Foundation

- [x] 1.1 Review the relevant Next.js 16 App Router documentation in `node_modules/next/dist/docs/` before editing application code.
- [x] 1.2 Define required environment variables: `NEXT_PUBLIC_POCKETBASE_URL`, `POCKETBASE_URL`, `POCKETBASE_ADMIN_EMAIL`, and `POCKETBASE_ADMIN_PASSWORD`.
- [x] 1.3 Add a PocketBase client module with typed helpers for auth state and collection access.
- [x] 1.4 Replace the starter home page with an application shell and navigation entry points for login, teacher, and student flows.
- [x] 1.5 Add shared loading, error, empty-state, and authorization-denied UI states.

## 2. PocketBase Data Model

- [x] 2.1 Define the PocketBase collections needed for profiles, exams, text questions, exam sessions, answers, camera snapshots, integrity events, and teacher review notes.
- [x] 2.2 Document collection fields, relationships, indexes, and access rules in a project file.
- [x] 2.3 Read preconfigured PocketBase role metadata so registered users are treated as teachers or students after Google login.
- [x] 2.4 Implement data access functions for exams, questions, sessions, answers, events, and reports.
- [x] 2.5 Add development-time backend configuration checks with clear errors when PocketBase is missing.

## 3. Authentication and Authorization

- [x] 3.1 Implement Google OAuth login through PocketBase.
- [x] 3.2 Implement persistent auth state restoration on page reload.
- [x] 3.3 Implement logout and auth cleanup.
- [x] 3.4 Add role-aware route guards for teacher-only and student-only areas.
- [x] 3.5 Verify unauthorized students cannot access teacher pages or another student's submission data.

## 4. Teacher Exam Authoring

- [x] 4.1 Build a teacher dashboard route showing owned exams and high-level counts.
- [x] 4.2 Build a create/edit exam form with title, description, scheduled start/end timestamps, integrity settings, and question order mode.
- [x] 4.3 Build question management for adding, editing, deleting, and ordering text-answer questions.
- [x] 4.4 Add draft and published exam states.
- [x] 4.5 Prevent publishing invalid exams and show blocking validation feedback.

## 5. Student Exam Taking

- [x] 5.1 Build the student exam list with availability status.
- [x] 5.2 Build exam start eligibility checks for published and available exams.
- [x] 5.3 Create exam sessions with start timestamps.
- [x] 5.4 Build the exam-taking interface for text-answer questions.
- [x] 5.5 Implement debounced autosave for answers with visible save status.
- [x] 5.6 Implement final submission with immutable submitted answers and submission timestamp.

## 6. Integrity Monitoring

- [x] 6.1 Add a simple monitoring notice and pre-check screen before monitored exams.
- [x] 6.2 Implement camera permission checks and camera status event recording.
- [x] 6.3 Implement camera snapshot capture every 10 minutes and persistence for exams with camera monitoring enabled.
- [x] 6.4 Track page visibility and focus changes during active exam sessions.
- [x] 6.5 Track paste events in answer fields.
- [x] 6.6 Track input timing metadata for typing speed analysis.
- [x] 6.7 Implement deterministic risk summary calculation from integrity events.
- [x] 6.8 Display student-facing warnings when required monitoring signals become unavailable.

## 7. Teacher Review and Reporting

- [x] 7.1 Build exam submission lists with student identity, submitted time, and risk level.
- [x] 7.2 Add filtering and sorting by risk level.
- [x] 7.3 Build submission report pages with answers and integrity summary.
- [x] 7.4 Build camera snapshot review in submission reports.
- [x] 7.5 Build chronological integrity event timelines.
- [x] 7.6 Add teacher review notes with reviewer and timestamp.
- [x] 7.7 Add dashboard aggregate metrics for participants, submissions, pending exams, and flagged sessions.

## 8. PocketBase MCP Preparation

- [x] 8.1 Define the MCP server scope for PocketBase schema inspection and safe development data access.
- [x] 8.2 Validate the provided PocketBase VPS URL and admin auth method from `.env.local` without exposing secret values.
- [x] 8.3 Implement a read-only-first MCP toolset for collections, fields, indexes, and rules.
- [x] 8.4 Require explicit approval for destructive MCP actions such as deleting records or changing schema.
- [x] 8.5 Document how Codex should connect to the PocketBase MCP in local development.

## 9. Verification

- [x] 9.1 Validate OpenSpec artifacts with `npm run ops:validate`.
- [x] 9.2 Run linting and fix any issues.
- [x] 9.3 Run a production build and confirm it succeeds.
- [ ] 9.4 Manually test the full teacher flow from login through exam creation and publishing.
- [ ] 9.5 Manually test the full student flow from login through monitored submission.
- [ ] 9.6 Manually test dashboard and report views with at least one low-risk and one high-risk submission.
