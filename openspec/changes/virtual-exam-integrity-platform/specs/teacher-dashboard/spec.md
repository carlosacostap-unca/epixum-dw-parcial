## ADDED Requirements

### Requirement: Teacher dashboard overview
The system SHALL provide a dashboard where teachers can see their exams, submission counts, and risk summaries.

#### Scenario: Teacher opens dashboard
- **WHEN** a teacher opens the dashboard
- **THEN** the system SHALL show a summary of exams owned by that teacher
- **AND** include counts for drafts, published exams, active sessions, and submitted sessions

### Requirement: Exam submission list
The system SHALL allow teachers to view submitted student attempts for each exam.

#### Scenario: Teacher opens exam submissions
- **WHEN** a teacher selects an exam with submissions
- **THEN** the system SHALL list submitted sessions with student identity, submission time, and risk level

### Requirement: Risk filtering
The system SHALL allow teachers to filter or sort submissions by risk level.

#### Scenario: Teacher filters high-risk submissions
- **WHEN** a teacher selects a high-risk filter
- **THEN** the system SHALL show only submissions matching that risk level

### Requirement: Administrative summary metrics
The system SHALL provide summary metrics suitable for a course-level administrative view.

#### Scenario: Teacher reviews exam health
- **WHEN** a teacher views dashboard metrics
- **THEN** the system SHALL show aggregate counts for participants, submitted exams, pending exams, and flagged sessions
