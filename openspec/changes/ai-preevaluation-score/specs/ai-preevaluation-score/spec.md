## ADDED Requirements

### Requirement: AI preevaluation suggested score
The system SHALL include a suggested numeric score from 0 to 10 in each AI preevaluation.

#### Scenario: Preevaluation generated
- **WHEN** a teacher generates an AI preevaluation for a submitted simulation
- **THEN** the stored preevaluation includes a suggested score between 0 and 10

### Requirement: Suggested score is advisory
The system SHALL present the suggested score as advisory and subject to teacher review.

#### Scenario: Teacher views preevaluation score
- **WHEN** a teacher opens a preevaluation with a suggested score
- **THEN** the UI shows the score as a suggested note and does not present it as the final grade
