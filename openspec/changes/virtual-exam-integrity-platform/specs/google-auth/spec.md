## ADDED Requirements

### Requirement: Google login
The system SHALL allow users to authenticate with a Google account through PocketBase OAuth.

#### Scenario: Successful Google login
- **WHEN** a user completes Google authentication successfully
- **THEN** the system SHALL create or reuse the corresponding PocketBase user session
- **AND** redirect the user to the correct role-specific area

#### Scenario: Failed Google login
- **WHEN** Google authentication fails or is cancelled
- **THEN** the system SHALL keep the user unauthenticated
- **AND** show an actionable login error

### Requirement: Role-aware access
The system SHALL distinguish teacher and student users from role metadata already stored in PocketBase and SHALL restrict protected pages by role.

#### Scenario: Registered teacher logs in
- **WHEN** an authenticated user has the teacher role in PocketBase
- **THEN** the system SHALL route the user to the teacher area

#### Scenario: Teacher opens teacher dashboard
- **WHEN** an authenticated teacher opens the dashboard
- **THEN** the system SHALL show teacher exam management and reporting features

#### Scenario: Registered student logs in
- **WHEN** an authenticated user has the student role in PocketBase
- **THEN** the system SHALL route the user to the student exam area

#### Scenario: Student opens teacher dashboard
- **WHEN** an authenticated student attempts to open a teacher-only page
- **THEN** the system SHALL deny access
- **AND** redirect the student to the student exam area or an authorization error page

#### Scenario: User has no supported role
- **WHEN** an authenticated user has no teacher or student role in PocketBase
- **THEN** the system SHALL deny access to protected role areas
- **AND** show an account configuration error

### Requirement: Session persistence
The system SHALL preserve authenticated sessions across page reloads until the PocketBase auth token expires or the user logs out.

#### Scenario: Authenticated user reloads the page
- **WHEN** an authenticated user reloads the application
- **THEN** the system SHALL restore the current auth state from PocketBase auth storage

### Requirement: Logout
The system SHALL allow authenticated users to log out.

#### Scenario: User logs out
- **WHEN** an authenticated user selects logout
- **THEN** the system SHALL clear the PocketBase auth session
- **AND** redirect the user to the login page
