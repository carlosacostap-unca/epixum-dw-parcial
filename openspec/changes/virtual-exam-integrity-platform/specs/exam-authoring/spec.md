## ADDED Requirements

### Requirement: Teacher can create exams
The system SHALL allow teachers to create exams with title, description, scheduled start timestamp, scheduled end timestamp, integrity configuration, and question order mode.

#### Scenario: Teacher creates a draft exam
- **WHEN** a teacher submits valid exam details
- **THEN** the system SHALL create a draft exam owned by that teacher

#### Scenario: Teacher submits incomplete exam details
- **WHEN** required exam details are missing
- **THEN** the system SHALL reject the save
- **AND** show validation feedback

#### Scenario: Teacher sets invalid exam window
- **WHEN** a teacher sets an end timestamp that is not after the start timestamp
- **THEN** the system SHALL reject the save
- **AND** show validation feedback for the availability window

### Requirement: Teacher can manage questions
The system SHALL allow teachers to add, edit, remove, and reorder text-answer questions within a draft exam.

#### Scenario: Teacher adds a question
- **WHEN** a teacher adds a valid question prompt to a draft exam
- **THEN** the system SHALL persist the question with its display order

#### Scenario: Teacher removes a question
- **WHEN** a teacher removes a question from a draft exam
- **THEN** the system SHALL exclude that question from future student attempts

#### Scenario: Teacher creates non-text question type
- **WHEN** a teacher attempts to add a multiple-choice, file-upload, or other non-text question type
- **THEN** the system SHALL reject the question type for the first version
- **AND** explain that only text-answer questions are supported

### Requirement: Teacher can configure question order
The system SHALL allow teachers to choose fixed or randomized question order per exam, with fixed order as the default.

#### Scenario: Teacher keeps fixed order
- **WHEN** a teacher creates an exam without changing question order settings
- **THEN** the system SHALL use the teacher-defined question order for students

#### Scenario: Teacher enables randomized order
- **WHEN** a teacher enables randomized question order for an exam
- **THEN** the system SHALL present the exam questions in randomized order for student sessions

### Requirement: Teacher can publish exams
The system SHALL allow teachers to publish an exam only when it has the required configuration and at least one question.

#### Scenario: Teacher publishes a valid exam
- **WHEN** a teacher publishes an exam with valid settings and questions
- **THEN** the system SHALL make the exam available to eligible students according to its availability rules

#### Scenario: Teacher publishes an invalid exam
- **WHEN** a teacher attempts to publish an exam without questions
- **THEN** the system SHALL keep the exam in draft state
- **AND** show the blocking validation issue

### Requirement: Teacher can configure integrity monitoring
The system SHALL allow teachers to choose which integrity checks are required for an exam.

#### Scenario: Teacher requires camera monitoring
- **WHEN** a teacher enables camera monitoring for an exam
- **THEN** students SHALL be required to grant camera permission before starting that exam

#### Scenario: Teacher disables camera monitoring
- **WHEN** a teacher disables camera monitoring for an exam
- **THEN** students SHALL NOT be required to grant camera permission before starting that exam
- **AND** the exam SHALL NOT capture camera snapshots

#### Scenario: Teacher enables typing analysis
- **WHEN** a teacher enables typing analysis
- **THEN** the exam session SHALL record input timing signals while the student answers text questions
