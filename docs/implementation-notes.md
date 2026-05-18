# Implementation notes

## Current cut

The first implementation pass covers the application foundation:

- Next.js App Router shell
- PocketBase browser and server clients
- Google OAuth entry point through PocketBase
- auth state restoration and logout
- role-aware gates for `docente`, `admin`, and `estudiante`
- initial teacher and student dashboards
- shared loading, empty, notice, and error states
- documented PocketBase schema expectations

## Collection status

The connected PocketBase instance already has a `users` auth collection with `role` values:

- `admin`
- `docente`
- `estudiante`

The simulation-specific collections still need to be created or confirmed:

- `simulation_sessions`
- `simulation_questions`
- `simulation_answers`
- `integrity_events`
- `camera_snapshots`
- `teacher_review_notes`
