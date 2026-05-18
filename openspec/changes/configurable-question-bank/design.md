## Context

The application already uses PocketBase as the source of truth for auth and exam data. Existing exam authoring stores exam-specific prompts in `exam_questions`, which are tied to a single exam and do not include model solutions. The question bank should introduce reusable teacher-owned content and make exam authoring choose from that reusable content instead of creating free-form exam-only questions.

## Goals / Non-Goals

**Goals:**

- Provide teacher-owned categories for organizing reusable questions.
- Provide teacher-owned bank questions with prompt, solution, required category assignment, and question type.
- Keep question bank records separate from exam-specific `exam_questions`.
- Compose exams from bank questions instead of free-text exam questions.
- Protect bank content so teachers can only manage their own categories and questions, while admins can inspect or manage all records.
- Keep exam delivery stable by snapshotting the selected bank question prompt into the exam question record.

**Non-Goals:**

- Sharing categories or questions between teachers.
- Supporting multiple choice answer-option modeling, file upload, scoring rubrics, tags, or difficulty levels.
- Exposing model solutions to students.
- AI generation of questions or solutions.

## Decisions

1. Add a new `question_categories` PocketBase collection.

   Each category belongs to a teacher and stores a required `name`. An optional `description` can be included if the UI needs space for teacher notes, but the first implementation should not depend on it. Category records should be indexed by `teacher` and `name` to support teacher-scoped browsing and uniqueness validation.

   Alternative considered: store categories as a select field on questions. That would be simpler at first but would make teacher-specific category management, renaming, and filtering harder.

2. Add a new `question_bank_questions` PocketBase collection.

   Each bank question belongs to a teacher, references one `question_categories` record, and stores required `prompt`, `solution`, and `type` fields. The supported type values are `Para desarrollar` and `Multiple choice`. Keeping `teacher` on the question as well as the category enables direct access rules and efficient teacher-scoped queries.

   Alternative considered: extend `exam_questions` with optional solution and category fields. That would couple reusable content to exams, complicate deletion semantics, and risk exposing solutions in student-facing exam reads.

3. Use teacher-scoped access rules.

   Teachers can list, view, create, update, and delete their own categories and questions. Admins can access all records. Students cannot access question bank records. Create and update validation must ensure a question category belongs to the same teacher as the question.

   Alternative considered: rely only on UI filtering. That would be easier to implement but would not enforce ownership at the data boundary.

4. Block category deletion while questions remain assigned.

   The first version should prevent deleting a category that still has bank questions. This avoids unexpected cascading data loss and forces the teacher to reassign or delete questions intentionally.

   Alternative considered: cascade delete questions when a category is deleted. That is faster for cleanup but riskier for reusable academic content.

5. Add a teacher route under the existing teacher area.

   The question bank UI should live under a route such as `/teacher/question-bank`, reuse the existing teacher auth gate, and follow the current app's dashboard/editor patterns. The UI should support category navigation/filtering plus create/edit/delete flows for categories and questions.

   Alternative considered: add question bank controls inside exam authoring. Since reuse in exams is out of scope for this change, a standalone teacher area keeps the feature focused.

6. Compose exams from bank questions.

   Exam authoring should list the teacher's bank questions and let the teacher add selected questions to the exam. `exam_questions` should store a required relation to `question_bank_questions` for newly authored exam questions plus a copied `prompt` snapshot and order. The copied prompt is what students read during exam taking, so later edits in the bank do not mutate already-authored exams.

   Alternative considered: reference the bank question directly at exam-taking time. That would avoid duplication but risks changing published exams when the bank question is edited and could expose bank solutions if access rules or expands are misconfigured.

7. Add question type as bank metadata.

   The first type implementation classifies questions as `Para desarrollar` or `Multiple choice` without introducing answer options or auto-grading. Existing generated bank questions should be migrated to `Para desarrollar` because their prompts ask for textual development or code submission.

## Risks / Trade-offs

- Category ownership drift -> Validate same-teacher relationships in server-side actions/data helpers and PocketBase rules.
- Accidental solution exposure -> Keep bank reads teacher/admin-only and do not join bank solutions into student exam data.
- Duplicate categories -> Enforce or validate teacher-scoped category name uniqueness.
- Deleting useful content -> Block category deletion when dependent questions exist, and ask teachers to reassign or delete questions first.
- Bank edits changing published exams -> Snapshot the prompt when adding a bank question to an exam.
- Duplicate selected questions -> Prevent the same bank question from being added to the same exam more than once.

## Migration Plan

1. Extend the PocketBase schema tooling and schema documentation with `question_categories` and `question_bank_questions`.
2. Add TypeScript collection constants and record types.
3. Add teacher-facing data helpers for listing and mutating categories and questions.
4. Add the `/teacher/question-bank` UI and link it from the teacher dashboard.
5. Update exam authoring to select bank questions and save `exam_questions.bankQuestion` snapshots.
6. Add focused tests for teacher access, validation, category filtering, solution visibility, and exam authoring from the bank.
7. Add the bank question type field and migrate existing questions to `Para desarrollar`.

Rollback can remove the new route and helpers, then remove the new PocketBase collections if no production question bank data must be preserved.

## Open Questions

- Should category names be strictly unique per teacher in PocketBase rules or enforced through application validation plus indexes?
- Should solutions use the same rich editor field type as exam answer text, or plain text for the first version?
