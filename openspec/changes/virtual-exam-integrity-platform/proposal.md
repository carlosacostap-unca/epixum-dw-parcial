## Why

Teachers need to run exams online even when they cannot rely on in-person supervision. The application should reduce opportunities for academic fraud, capture integrity signals during the exam, and give teachers enough evidence to review suspicious submissions without pretending that automated monitoring can prove misconduct by itself.

## What Changes

- Build a web application for virtual exams with two primary roles: teachers and students.
- Allow teachers to create, configure, publish, and review exams.
- Allow students already registered in PocketBase with the student role to authenticate with Google, enter published exams during their scheduled window, answer questions, and submit their work online.
- Track exam integrity signals such as focus loss, camera availability, student presence, camera snapshots every 10 minutes when enabled, clipboard/paste attempts, response typing patterns, and unusually fast text entry.
- Provide a teacher dashboard with summary data, risk indicators, submitted answers, timestamps, and report views.
- Integrate authentication and persistence through PocketBase, with the expectation that the PocketBase instance may run on the user's VPS.
- Define a future MCP integration point for PocketBase operations, so development agents can inspect and manage the configured PocketBase schema and data safely.
- Avoid payment flows and ecommerce features.

## Capabilities

### New Capabilities

- `google-auth`: Google-based login and role-aware access for teachers and students.
- `exam-authoring`: Teacher workflows for creating exams, questions, availability windows, and exam configuration.
- `exam-taking`: Student workflows for starting, answering, autosaving, and submitting an exam.
- `integrity-monitoring`: Client-side integrity signal capture during an active exam.
- `teacher-dashboard`: Teacher-facing overview for active exams, submissions, risk summaries, and administrative metrics.
- `exam-reporting`: Report views for submitted exams, answers, timestamps, and integrity events.
- `pocketbase-integration`: Persistence and authentication integration with a PocketBase backend, including a future MCP access path for development workflows.

### Modified Capabilities

- None.

## Impact

- Replaces the default Next.js starter experience with a role-based exam application.
- Adds application routes for login, teacher dashboard, exam authoring, exam taking, submission review, and reports.
- Adds PocketBase as the backend system for users, exams, text questions, submissions, answers, camera snapshots, integrity events, and report data.
- Requires Google OAuth configuration through PocketBase.
- Requires browser APIs during exam sessions, including camera/media permissions, page visibility, focus/blur events, clipboard/paste detection, and keyboard/input timing.
- Requires careful UX copy around monitoring consent, privacy, accessibility, and the fact that integrity signals are evidence for review rather than automatic proof of cheating.
