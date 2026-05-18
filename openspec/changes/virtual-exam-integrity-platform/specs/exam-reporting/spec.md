## ADDED Requirements

### Requirement: Submission report
The system SHALL provide a report for each submitted exam session.

#### Scenario: Teacher opens a submission report
- **WHEN** a teacher opens a submitted session
- **THEN** the system SHALL show student identity, exam title, start timestamp, submission timestamp, answers, and risk summary

### Requirement: Camera snapshot review
The system SHALL show captured camera snapshots in the submitted session report when snapshots exist.

#### Scenario: Report contains camera snapshots
- **WHEN** a submitted session has camera snapshots
- **THEN** the system SHALL show the snapshots with capture timestamps

#### Scenario: Report has no camera snapshots
- **WHEN** a submitted session has no camera snapshots
- **THEN** the system SHALL show that no snapshots were captured for that session

### Requirement: Integrity event timeline
The system SHALL show a chronological timeline of integrity events for each submitted session.

#### Scenario: Report contains integrity events
- **WHEN** a submitted session has integrity events
- **THEN** the system SHALL show the events in chronological order with type, timestamp, severity, and relevant metadata

#### Scenario: Report has no integrity events
- **WHEN** a submitted session has no integrity events
- **THEN** the system SHALL show that no suspicious events were recorded

### Requirement: Report export readiness
The system SHALL structure report data so it can be exported later without changing the core submission model.

#### Scenario: Report data is requested
- **WHEN** the application loads a submission report
- **THEN** the system SHALL retrieve report data from normalized submission, answer, camera snapshot, and integrity event records

### Requirement: Teacher review notes
The system SHALL allow teachers to record review notes for a submitted session.

#### Scenario: Teacher adds review note
- **WHEN** a teacher saves a note on a submission report
- **THEN** the system SHALL persist the note with the reviewing teacher and timestamp
