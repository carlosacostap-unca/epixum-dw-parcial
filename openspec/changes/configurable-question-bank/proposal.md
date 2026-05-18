## Why

Teachers need a reusable place to manage questions independently from individual exams. A configurable question bank reduces repeated authoring work and makes it easier to organize, review, and reuse questions by topic or unit.

## What Changes

- Add a teacher-managed question bank.
- Allow teachers to create, edit, and remove question categories.
- Allow teachers to create, edit, and remove questions with a prompt, solution, and assigned category.
- Allow teachers to browse and filter questions by category.
- Allow teachers to compose exams by selecting questions from their question bank instead of writing exam-only text questions.
- Preserve ownership so teachers manage their own categories and questions.
- No breaking changes.

## Capabilities

### New Capabilities

- `question-bank`: Teacher workflows and persistence rules for managing reusable categorized questions with prompts and solutions.

### Modified Capabilities

- None.

## Impact

- Adds teacher-facing routes or views for question bank category and question management.
- Adds backend persistence for question categories and reusable questions.
- Adds validation for required category name, question prompt, question solution, and category assignment.
- Updates exam authoring so exam questions are selected from the teacher's question bank and stored as exam question snapshots.
