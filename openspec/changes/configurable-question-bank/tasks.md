## 1. Schema and Types

- [x] 1.1 Extend PocketBase schema documentation with `question_categories` and `question_bank_questions`.
- [x] 1.2 Update the schema creation tooling to create the new collections, fields, rules, and indexes.
- [x] 1.3 Add collection constants and TypeScript record types for categories and bank questions.
- [x] 1.4 Keep the question bank free of AI generation configuration.
- [x] 1.5 Verify schema rules prevent students and unrelated teachers from reading or mutating bank records.

## 2. Data Layer

- [x] 2.1 Add teacher-scoped helpers to list categories and questions.
- [x] 2.2 Add create, update, and delete helpers for teacher-owned categories.
- [x] 2.3 Add create, update, and delete helpers for teacher-owned bank questions.
- [x] 2.4 Validate required category name, prompt, solution, and category assignment before saving.
- [x] 2.5 Block category deletion when assigned questions exist.

## 3. Teacher UI

- [x] 3.1 Add a `/teacher/question-bank` route behind the teacher role gate.
- [x] 3.2 Build category management controls for create, rename, select, and delete.
- [x] 3.3 Build question management controls for create, edit, delete, and category assignment.
- [x] 3.4 Add grouped or filtered question browsing by selected category.
- [x] 3.5 Link the question bank from the teacher dashboard or teacher navigation.

## 4. Verification

- [x] 4.1 Add focused tests for category CRUD, question CRUD, filtering, and validation errors.
- [x] 4.2 Add access tests covering student denial and teacher ownership isolation.
- [x] 4.3 Run lint/build and the relevant Playwright flow for teacher question bank management.

## 5. Exam Authoring Integration

- [x] 5.1 Document and add an `exam_questions.bankQuestion` relation to the schema tooling.
- [x] 5.2 Add TypeScript/data support for exam questions linked to bank questions.
- [x] 5.3 Update the exam editor to add, reorder, and remove questions selected from the teacher's bank.
- [x] 5.4 Prevent duplicate bank questions and publishing without selected bank questions.
- [x] 5.5 Verify students see prompt snapshots and never see bank solutions.

## 6. Question Type

- [x] 6.1 Document and add `question_bank_questions.type` with values `Para desarrollar` and `Multiple choice`.
- [x] 6.2 Add TypeScript/data support for question type.
- [x] 6.3 Update the teacher question bank UI to create, edit, and display question type.
- [x] 6.4 Migrate the existing bank questions to `Para desarrollar`.
- [x] 6.5 Run schema, lint, and relevant validation checks.
