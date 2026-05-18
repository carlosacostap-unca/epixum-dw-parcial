## ADDED Requirements

### Requirement: Teacher can request AI preevaluation
The system SHALL allow a teacher to request an AI preevaluation for a submitted simulation session they own.

#### Scenario: Teacher requests preevaluation
- **WHEN** a teacher opens a submitted simulation report and clicks the preevaluation action
- **THEN** the system generates a preevaluation for that submitted session and stores it

#### Scenario: Unauthorized user requests preevaluation
- **WHEN** a user who is not the owning teacher requests preevaluation
- **THEN** the system rejects the request without exposing answers or solutions

### Requirement: Preevaluation uses submission context
The system SHALL include the session questions, student answers, categories, and available bank solutions in the server-side AI prompt.

#### Scenario: Preevaluation is generated
- **WHEN** the AI preevaluation runs for a submitted session
- **THEN** the result reflects the questions and answers from that session

### Requirement: Structured preevaluation result
The system SHALL store structured AI output with summary, strengths, improvement points, per-question observations, suggested follow-up, and warnings.

#### Scenario: Teacher opens existing preevaluation
- **WHEN** a teacher opens a report with a stored preevaluation
- **THEN** the system shows the structured result without calling AI again

### Requirement: Human review framing
The system SHALL present AI preevaluation as advisory feedback that requires teacher review.

#### Scenario: Preevaluation displayed
- **WHEN** a preevaluation is shown to a teacher
- **THEN** the UI states that it is not a final grade or automatic decision
