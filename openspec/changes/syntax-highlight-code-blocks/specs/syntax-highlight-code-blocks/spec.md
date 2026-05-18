## ADDED Requirements

### Requirement: Syntax highlighted code blocks
The system SHALL visually highlight common syntax tokens inside rendered code blocks.

#### Scenario: HTML code is displayed
- **WHEN** a rendered code block contains HTML
- **THEN** tag names, attributes, and string values are visually distinguished

#### Scenario: JavaScript or CSS code is displayed
- **WHEN** a rendered code block contains JavaScript, TypeScript, or CSS
- **THEN** common keywords, strings, comments, numbers, and punctuation are visually distinguished

### Requirement: Safe rendering
The system SHALL keep code content escaped and non-executable while applying syntax highlighting.

#### Scenario: Code contains HTML tags
- **WHEN** code contains HTML tags
- **THEN** the tags are shown as code text and are not interpreted as DOM elements
