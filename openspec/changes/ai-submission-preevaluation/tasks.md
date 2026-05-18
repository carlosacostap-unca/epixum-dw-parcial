## 1. Schema And Data

- [x] 1.1 Add `ai_preevaluations` to PocketBase schema tooling and docs.
- [x] 1.2 Add TypeScript record types and data helpers for preevaluations.

## 2. AI Endpoint

- [x] 2.1 Add a server-side preevaluation endpoint that validates teacher ownership.
- [x] 2.2 Build the OpenAI request using submitted answers, question snapshots, and bank solutions.
- [x] 2.3 Persist structured preevaluation output and return it to the UI.

## 3. Teacher Report UI

- [x] 3.1 Load existing preevaluations in the teacher submission report.
- [x] 3.2 Add controls to generate/regenerate AI preevaluation.
- [x] 3.3 Render summary, strengths, improvements, per-question observations, warnings, and human-review notice.

## 4. Tests And Validation

- [x] 4.1 Update fixtures and tests for stored preevaluation display.
- [x] 4.2 Add endpoint-level coverage for authorization or missing configuration where practical.
- [x] 4.3 Run schema, lint, build, e2e, and OpenSpec validation.
