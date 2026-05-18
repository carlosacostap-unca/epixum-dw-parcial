## ADDED Requirements

### Requirement: Exam monitoring consent
The system SHALL show a simple monitoring notice before a student starts a monitored exam.

#### Scenario: Student views monitoring notice
- **WHEN** a student opens the pre-check flow for a monitored exam
- **THEN** the system SHALL explain that monitoring events and camera snapshots may be recorded

#### Scenario: Student continues after monitoring notice
- **WHEN** a student continues after viewing the monitoring notice
- **THEN** the system SHALL allow the pre-check flow to continue

### Requirement: Camera status tracking
The system SHALL track camera permission and camera stream status for exams that require camera monitoring.

#### Scenario: Camera permission granted
- **WHEN** the student grants camera access before starting the exam
- **THEN** the system SHALL record that camera monitoring is available
- **AND** allow the exam to start

#### Scenario: Camera permission denied
- **WHEN** the student denies camera access for a camera-required exam
- **THEN** the system SHALL prevent the exam from starting
- **AND** record a camera denied integrity event

#### Scenario: Camera stream stops during exam
- **WHEN** the active camera stream stops during an exam
- **THEN** the system SHALL record a camera unavailable integrity event
- **AND** show a warning to the student

### Requirement: Camera snapshot capture
The system SHALL capture camera snapshots every 10 minutes during active exams where camera monitoring is enabled.

#### Scenario: Camera-monitored exam is active
- **WHEN** a student is taking an active exam with camera monitoring enabled
- **THEN** the system SHALL capture camera snapshots every 10 minutes
- **AND** store each snapshot with session reference and timestamp

#### Scenario: Camera monitoring is disabled
- **WHEN** a student is taking an active exam with camera monitoring disabled
- **THEN** the system SHALL NOT request camera access
- **AND** SHALL NOT capture camera snapshots

### Requirement: Focus and visibility tracking
The system SHALL record and warn when an exam page loses focus or becomes hidden during an active exam session, without automatically blocking or ending the session.

#### Scenario: Student leaves exam tab
- **WHEN** the exam page becomes hidden during an active session
- **THEN** the system SHALL record a visibility lost integrity event with timestamp
- **AND** warn the student to return focus to the exam

#### Scenario: Student returns to exam tab
- **WHEN** the exam page becomes visible again after being hidden
- **THEN** the system SHALL record a visibility restored integrity event with timestamp

#### Scenario: Student repeatedly loses focus
- **WHEN** the student repeatedly loses focus during an active session
- **THEN** the system SHALL continue recording and warning
- **AND** SHALL NOT automatically block, submit, or end the session solely because of focus loss

### Requirement: Clipboard and paste tracking
The system SHALL record paste attempts into answer fields during an active exam session.

#### Scenario: Student pastes text into answer
- **WHEN** a paste event occurs in an answer field
- **THEN** the system SHALL record a paste attempt integrity event with question reference and timestamp

### Requirement: Typing pattern tracking
The system SHALL record input timing signals that can identify unusually fast or non-human text entry patterns.

#### Scenario: Student enters answer text
- **WHEN** a student types in an answer field
- **THEN** the system SHALL record enough timing metadata to calculate typing speed and burst anomalies

#### Scenario: Input speed exceeds threshold
- **WHEN** calculated typing speed exceeds the configured human-plausibility threshold
- **THEN** the system SHALL mark the related answer or session with a typing anomaly event

### Requirement: Integrity risk summary
The system SHALL compute a risk summary for each submitted exam session using recorded integrity events.

#### Scenario: Session has multiple suspicious events
- **WHEN** a submitted session contains repeated focus losses, camera failures, paste attempts, or typing anomalies
- **THEN** the system SHALL assign a higher risk level to the session

#### Scenario: Session has no suspicious events
- **WHEN** a submitted session has no recorded suspicious integrity events
- **THEN** the system SHALL assign the lowest risk level to the session
