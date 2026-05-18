## ADDED Requirements

### Requirement: Dynamic simulation entry point
The system SHALL provide students with a single dynamic simulation entry point instead of listing teacher-created exams.

#### Scenario: Student opens dashboard
- **WHEN** a student opens the student dashboard
- **THEN** the system shows an action to start or continue a dynamic simulation

### Requirement: Required question composition
The system SHALL build each new simulation with 5 questions from `Interpretación teórica`, 1 question from `Corrección de código`, and 1 question from `Implementar nueva característica`.

#### Scenario: Bank has enough questions
- **WHEN** a student starts a simulation and a teacher has enough questions in the required categories
- **THEN** the system creates a simulation session with exactly 7 question snapshots in the required category counts

#### Scenario: Bank does not have enough questions
- **WHEN** no teacher has enough questions in the required categories
- **THEN** the system does not create a simulation and explains which categories are required

### Requirement: Question snapshots
The system SHALL persist selected questions as session-owned snapshots containing the bank question, prompt, type, category label, and display order.

#### Scenario: Bank question changes after start
- **WHEN** a teacher edits a bank question after a student started a simulation
- **THEN** the student's existing simulation continues to show the original snapshot prompt

### Requirement: Remove exam entity from user workflow
The system SHALL remove teacher-created exam management from the user interface and data layer used by the active application.

#### Scenario: Teacher opens dashboard
- **WHEN** a teacher opens the dashboard
- **THEN** the system shows bank/question and simulation delivery information instead of exam creation or edit controls

### Requirement: Dynamic simulation submissions
The system SHALL allow students to answer, autosave, submit, and be reviewed through the dynamic simulation session.

#### Scenario: Student submits simulation
- **WHEN** a student answers the dynamic simulation and submits
- **THEN** the system stores answers, calculates risk, and makes the submission visible to the owning teacher

#### Scenario: Teacher reviews simulation submission
- **WHEN** a teacher opens a submitted simulation session they own
- **THEN** the system shows the student, answers, question prompts, integrity events, snapshots, and review notes
