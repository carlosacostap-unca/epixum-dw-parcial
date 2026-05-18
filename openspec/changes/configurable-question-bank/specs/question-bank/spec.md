## ADDED Requirements

### Requirement: Teacher can manage question categories
The system SHALL allow authenticated teachers to create, rename, view, and delete their own question categories.

#### Scenario: Teacher creates a category
- **WHEN** a teacher submits a valid category name
- **THEN** the system SHALL create a category owned by that teacher

#### Scenario: Teacher submits an empty category name
- **WHEN** a teacher submits a category without a name
- **THEN** the system SHALL reject the save
- **AND** show validation feedback

#### Scenario: Teacher views categories
- **WHEN** a teacher opens the question bank
- **THEN** the system SHALL list only categories owned by that teacher

#### Scenario: Teacher deletes an unused category
- **WHEN** a teacher deletes a category that has no assigned questions
- **THEN** the system SHALL remove the category from the question bank

#### Scenario: Teacher deletes a category with questions
- **WHEN** a teacher attempts to delete a category that has assigned questions
- **THEN** the system SHALL keep the category
- **AND** explain that the questions must be reassigned or deleted first

### Requirement: Teacher can manage bank questions
The system SHALL allow authenticated teachers to create, edit, view, and delete their own bank questions with prompt, solution, category, and type.

#### Scenario: Teacher creates a bank question
- **WHEN** a teacher submits a prompt, solution, category they own, and valid type
- **THEN** the system SHALL create a bank question owned by that teacher

#### Scenario: Teacher submits an incomplete bank question
- **WHEN** a teacher submits a bank question without prompt, solution, category, or type
- **THEN** the system SHALL reject the save
- **AND** show validation feedback for the missing fields

#### Scenario: Teacher selects a question type
- **WHEN** a teacher creates or edits a bank question
- **THEN** the system SHALL allow selecting either `Para desarrollar` or `Multiple choice`
- **AND** persist the selected type

#### Scenario: Teacher edits a bank question
- **WHEN** a teacher updates the prompt, solution, category, or type of a bank question they own
- **THEN** the system SHALL persist the updated question

#### Scenario: Teacher deletes a bank question
- **WHEN** a teacher deletes a bank question they own
- **THEN** the system SHALL remove that question from the question bank

### Requirement: Teacher can browse questions by category
The system SHALL allow teachers to browse their question bank grouped or filtered by category.

#### Scenario: Teacher filters by category
- **WHEN** a teacher selects a category in the question bank
- **THEN** the system SHALL show only that teacher's questions assigned to the selected category

#### Scenario: Teacher views all questions
- **WHEN** a teacher clears the category filter
- **THEN** the system SHALL show all questions owned by that teacher

### Requirement: Existing questions receive a default type
The system SHALL migrate existing bank questions to a default type of `Para desarrollar`.

#### Scenario: Existing bank questions are migrated
- **WHEN** the question type field is introduced
- **THEN** every existing bank question SHALL be updated with type `Para desarrollar`

### Requirement: Teacher can compose exams from bank questions
The system SHALL allow teachers to add questions to an exam only by selecting questions from their own question bank.

#### Scenario: Teacher adds a bank question to a draft exam
- **WHEN** a teacher selects a bank question they own while editing a draft exam
- **THEN** the system SHALL add that question to the exam question list
- **AND** store a snapshot of the selected bank question prompt for exam delivery

#### Scenario: Teacher attempts to add a duplicate bank question
- **WHEN** a teacher selects a bank question already present in the exam
- **THEN** the system SHALL prevent adding the duplicate question
- **AND** show validation feedback

#### Scenario: Teacher attempts to publish without bank questions
- **WHEN** a teacher publishes an exam with no selected bank questions
- **THEN** the system SHALL reject publication
- **AND** explain that at least one bank question is required

#### Scenario: Teacher has no bank questions
- **WHEN** a teacher opens exam authoring without bank questions
- **THEN** the system SHALL explain that questions must be created in the question bank before adding them to an exam

#### Scenario: Student takes an exam composed from bank questions
- **WHEN** a student starts a published exam composed from bank questions
- **THEN** the system SHALL show the exam question prompt snapshots
- **AND** SHALL NOT show bank question solutions

### Requirement: Question bank access is role and owner constrained
The system SHALL prevent users from accessing question bank categories and questions they are not allowed to manage.

#### Scenario: Student attempts to access question bank
- **WHEN** an authenticated student requests the question bank
- **THEN** the system SHALL deny access

#### Scenario: Teacher attempts to use another teacher's category
- **WHEN** a teacher assigns a bank question to a category owned by another teacher
- **THEN** the system SHALL reject the save

#### Scenario: Teacher attempts to view another teacher's questions
- **WHEN** a teacher requests question bank records owned by another teacher
- **THEN** the system SHALL not return those records

### Requirement: Solutions remain teacher-only
The system SHALL keep bank question solutions visible only to authorized teachers and admins.

#### Scenario: Teacher views a question solution
- **WHEN** a teacher opens a bank question they own
- **THEN** the system SHALL show the stored solution

#### Scenario: Student requests a bank question solution
- **WHEN** a student attempts to read a bank question solution
- **THEN** the system SHALL deny access
