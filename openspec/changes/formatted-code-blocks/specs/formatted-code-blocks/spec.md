## ADDED Requirements

### Requirement: Code blocks are formatted
The system SHALL render code portions as visually distinct code blocks in student and teacher screens.

#### Scenario: Content includes fenced code
- **WHEN** a prompt, solution, answer, note, or preevaluation text includes triple-backtick code
- **THEN** the system shows that portion inside a formatted code section

#### Scenario: Content includes plain code-like lines
- **WHEN** a prompt, solution, answer, note, or preevaluation text includes standalone code-like lines
- **THEN** the system separates those lines into a formatted code section when practical

### Requirement: Narrative text remains readable
The system SHALL preserve non-code text around code blocks as readable prose.

#### Scenario: Mixed content is displayed
- **WHEN** content contains prose before and after a code block
- **THEN** the prose and code are rendered as separate readable sections in the original order
