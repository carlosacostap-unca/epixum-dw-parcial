## ADDED Requirements

### Requirement: Student can view available exams
The system SHALL show registered student users the published exams they are allowed to take, including each exam's scheduled start and end timestamps.

#### Scenario: Student has available exams
- **WHEN** an authenticated student opens the student area
- **THEN** the system SHALL list available exams with status and timing information

#### Scenario: Student has no available exams
- **WHEN** an authenticated student has no available exams
- **THEN** the system SHALL show an empty state explaining that no exams are available

### Requirement: Student can start an exam session
The system SHALL create an exam session when an eligible student starts an exam during its scheduled start and end window.

#### Scenario: Eligible student starts exam
- **WHEN** a student starts an available exam
- **THEN** the system SHALL create an active exam session with a start timestamp
- **AND** show the exam questions

#### Scenario: Student starts before scheduled start
- **WHEN** a student attempts to start an exam before its scheduled start timestamp
- **THEN** the system SHALL prevent the session from starting
- **AND** show when the exam becomes available

#### Scenario: Student starts after scheduled end
- **WHEN** a student attempts to start an exam after its scheduled end timestamp
- **THEN** the system SHALL prevent the session from starting
- **AND** show that the exam window has closed

### Requirement: Student sees configured question order
The system SHALL present questions according to the exam's configured question order mode.

#### Scenario: Exam uses fixed order
- **WHEN** a student starts an exam configured with fixed order
- **THEN** the system SHALL show questions in the teacher-defined order

#### Scenario: Exam uses randomized order
- **WHEN** a student starts an exam configured with randomized order
- **THEN** the system SHALL show questions in randomized order for that exam session

### Requirement: Student answers text questions
The system SHALL present only text-answer questions in the first version.

#### Scenario: Student opens active exam
- **WHEN** a student opens an active exam session
- **THEN** the system SHALL render each question with a text answer field

### Requirement: Student answers are autosaved
The system SHALL autosave student answers during an active exam session.

#### Scenario: Student types an answer
- **WHEN** a student edits an answer
- **THEN** the system SHALL persist the answer after a short debounce interval
- **AND** keep the exam session active

#### Scenario: Autosave fails
- **WHEN** an answer autosave fails
- **THEN** the system SHALL warn the student that the answer is not yet saved
- **AND** retry or allow a manual retry

### Requirement: Student can submit an exam
The system SHALL allow students to submit an active exam session and record the submission timestamp.

#### Scenario: Student submits exam
- **WHEN** a student confirms final submission
- **THEN** the system SHALL mark the session as submitted
- **AND** record submitted answers and submission timestamp

#### Scenario: Student edits after submission
- **WHEN** a student attempts to modify answers after submission
- **THEN** the system SHALL prevent changes to the submitted answers

### Requirement: Exam auto-submits at scheduled end
The system SHALL automatically submit an active exam session when the exam's scheduled end timestamp is reached.

#### Scenario: Scheduled end arrives during active session
- **WHEN** the exam scheduled end timestamp is reached while a student session is active
- **THEN** the system SHALL submit the latest autosaved answers
- **AND** record that the submission was automatic
