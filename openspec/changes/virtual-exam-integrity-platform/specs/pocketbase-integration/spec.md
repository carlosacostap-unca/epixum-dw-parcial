## ADDED Requirements

### Requirement: PocketBase configuration
The system SHALL connect to PocketBase using environment-based configuration.

#### Scenario: Public PocketBase URL is configured
- **WHEN** the browser-side application starts with a valid `NEXT_PUBLIC_POCKETBASE_URL`
- **THEN** the system SHALL use that public URL for Google OAuth and user-permitted PocketBase operations

#### Scenario: Server PocketBase URL is configured
- **WHEN** server-side code starts with a valid `POCKETBASE_URL`
- **THEN** the system SHALL use that server URL for backend PocketBase operations

#### Scenario: PocketBase URL is missing
- **WHEN** the application needs backend access without a configured PocketBase URL
- **THEN** the system SHALL show a clear configuration error in development

#### Scenario: Admin credentials are configured
- **WHEN** server-side development tooling needs administrative PocketBase access
- **THEN** the system SHALL read `POCKETBASE_ADMIN_EMAIL` and `POCKETBASE_ADMIN_PASSWORD` only from server-side environment variables
- **AND** SHALL NOT expose those values to browser code

### Requirement: PocketBase data model
The system SHALL persist core application data in PocketBase collections.

#### Scenario: User roles are configured
- **WHEN** teachers and students are registered in PocketBase
- **THEN** each user record SHALL include role metadata that identifies teacher or student access

#### Scenario: Exam data is saved
- **WHEN** a teacher creates exam content
- **THEN** the system SHALL store exam and question records in PocketBase

#### Scenario: Student submission is saved
- **WHEN** a student submits an exam
- **THEN** the system SHALL store session, answer, and submission timestamp records in PocketBase

#### Scenario: Integrity event is recorded
- **WHEN** an integrity signal occurs during an exam
- **THEN** the system SHALL store an integrity event associated with the exam session

#### Scenario: Camera snapshot is captured
- **WHEN** the application captures a camera snapshot during a monitored exam
- **THEN** the system SHALL store the snapshot file or file reference with its exam session, student, and capture timestamp

### Requirement: PocketBase authorization rules
The system SHALL enforce data access rules so teachers and students only access permitted records.

#### Scenario: Teacher reads owned exam data
- **WHEN** a teacher requests data for an exam they own
- **THEN** PocketBase rules SHALL allow access to that exam and its submissions

#### Scenario: Student reads another student's submission
- **WHEN** a student requests another student's submission
- **THEN** PocketBase rules SHALL deny access

### Requirement: PocketBase MCP development access
The system SHALL define a future MCP integration for safe development-time access to the PocketBase instance.

#### Scenario: Agent validates PocketBase schema through MCP
- **WHEN** an authorized development agent connects through the PocketBase MCP
- **THEN** the MCP SHALL allow read-only inspection of relevant collections, fields, indexes, and rules by default

#### Scenario: Agent attempts destructive MCP action
- **WHEN** an agent requests a destructive PocketBase operation through MCP
- **THEN** the MCP SHALL require explicit approval or deny the operation by default
