<!--
Sync Impact Report:
- Version: Initial → 1.0.0 (NEW CONSTITUTION)
- Project: Phase II Full-Stack Todo Application
- Modified Principles: N/A (initial creation)
- Added Sections:
  - Core Principles (8 principles)
  - Agent Rules & Restrictions
  - Security Constitution
  - Database Rules
  - Workflow Constitution
  - Documentation & Reference Rules
  - Acceptance Rules
  - Governance
- Removed Sections: N/A (initial creation)
- Templates Status:
  - ✅ plan-template.md: Reviewed - Constitution Check section aligns with new principles
  - ✅ spec-template.md: Reviewed - User scenarios and requirements align with spec-first approach
  - ✅ tasks-template.md: Reviewed - Task structure supports agent separation and testing workflow
- Follow-up TODOs:
  - None - all placeholders filled with concrete values
-->

# Phase II Full-Stack Todo Application Constitution

## Core Principles

### I. Spec-First, Code-Second

All features, APIs, and database changes MUST reference `/specs/` before implementation. No agent shall invent requirements outside the approved specifications. Every code change must be traceable back to a specification document.

**Rationale**: This ensures consistency, prevents scope creep, and maintains a single source of truth for requirements. All stakeholders can review specifications before implementation begins, reducing rework and misalignment.

### II. Agent Responsibility & Separation of Concerns

Each agent has a single, well-defined responsibility and specific skills. Agents communicate through specifications and outputs, not by modifying each other's domain. Cross-domain changes require explicit coordination through the spec workflow.

**Rationale**: Clear boundaries prevent conflicts, enable parallel work, and make debugging simpler. When issues arise, responsibility is unambiguous. This principle enables scalable team collaboration and maintains system integrity.

### III. User-Centric Security

JWT tokens MUST enforce user identity; `user_id` from URL parameters is NEVER trusted. Data isolation is MANDATORY at both the database and API level. Every operation must verify the authenticated user's authorization before accessing or modifying data.

**Rationale**: Security cannot be layered on afterward. By enforcing authentication and authorization at every layer, we prevent data leaks, unauthorized access, and privilege escalation attacks.

### IV. Stateless Authentication

The backend does NOT maintain session state. The frontend MUST attach JWT to all requests via `Authorization: Bearer <token>` header. Token validation is mandatory in backend middleware.

**Rationale**: Stateless authentication enables horizontal scaling, simplifies deployment, and reduces server memory requirements. It also aligns with modern API design patterns and microservices architecture.

### V. Spec-Driven Validation (Quality Gate)

The QA agent MUST verify compliance with all acceptance criteria before marking tasks done. Any deviation from the specification MUST be reported and documented. No feature is complete until it passes all defined acceptance criteria.

**Rationale**: Quality cannot be inspected in at the end. Continuous validation against specifications ensures that what is built matches what was designed, reducing technical debt and post-deployment issues.

### VI. Monorepo & Shared Context

All code and specifications reside in one repository. Root `/CLAUDE.md` provides global context. Agents reference specifications via `@specs/...` notation. Version control and documentation are unified.

**Rationale**: A monorepo simplifies dependency management, ensures consistent versioning, and enables atomic commits across multiple components. Shared context prevents duplication and miscommunication.

### VII. Separation of Layers

- **Frontend**: Handles UI + API consumption only
- **Backend**: Handles business logic + JWT verification + database operations
- **Database Agent**: Ensures schema correctness and optimization
- **Logging/Monitoring Agent**: Ensures operational visibility
- **Notification Agent**: Handles user alerts and notifications

Each layer has clear responsibilities and does NOT cross boundaries.

**Rationale**: Layer separation enables independent testing, technology substitution, and parallel development. It also makes the system easier to understand, maintain, and scale.

### VIII. Test-First Discipline

Tests MUST be written before implementation. Follow the Red-Green-Refactor cycle: Write failing test → Implement feature → Refactor. Integration tests are required for new library contracts, contract changes, inter-service communication, and shared schemas.

**Rationale**: Test-first development catches design flaws early, provides living documentation, and gives confidence for refactoring. It ensures that code is testable by design, not by accident.

## Agent Rules & Restrictions

| Agent | Rules / Restrictions |
|-------|---------------------|
| **Spec Analyst** | Only review and clarify specifications; CANNOT write code or implement features |
| **Backend** | MUST enforce JWT; MUST follow spec; CANNOT modify frontend code |
| **Frontend** | MUST consume APIs via API client; CANNOT access database directly; MUST handle JWT storage and transmission |
| **Authentication** | Manage JWT & security flows; CANNOT implement frontend UI or backend CRUD operations |
| **Database** | Define schemas & indexes only; CANNOT implement business logic or API endpoints |
| **QA** | Test all features & report violations; CANNOT modify implementation code |
| **Logging & Monitoring** | Track events & performance; CANNOT change core business logic |
| **Notification** | Trigger alerts; respect user preferences; CANNOT change core business logic |

**Enforcement**: Any violation of these boundaries must be flagged during code review. Agents found violating their boundaries must have their changes reverted and reimplemented correctly.

## Security Constitution

1. **JWT Configuration**: JWT tokens issued via Better Auth with shared secret `BETTER_AUTH_SECRET`
2. **Request Authentication**: Every request MUST include token in `Authorization: Bearer <token>` header
3. **Token Validation**: Token validation is MANDATORY in backend middleware before processing any request
4. **User Filtering**: Task operations MUST be filtered by authenticated `user_id` from JWT payload
5. **Error Responses**:
   - Unauthorized requests → HTTP 401 (no token or invalid token)
   - Forbidden requests → HTTP 403 (valid token, insufficient permissions)
6. **Logging Security**: Logs CANNOT store sensitive information (passwords, JWTs, emails in plain text)

**Security Review**: All API endpoints must pass security review before deployment. Any endpoint that bypasses JWT validation must be explicitly documented and justified.

## Database Rules

1. **Tasks Table Schema**: MUST have `id`, `user_id`, `title`, `description`, `completed`, `created_at`, `updated_at`
2. **Indexing**: MUST have index on `user_id` and `completed` for efficient filtering
3. **Foreign Keys**: `user_id` → `users.id` foreign key constraint MUST be enforced
4. **Access Pattern**: NO direct frontend database access; all queries go through backend API
5. **Schema Compliance**: Database schema MUST match `/specs/database/schema.md` exactly

**Performance Requirements**: All queries on the tasks table must execute in <50ms at p95 for datasets up to 10,000 tasks per user.

## Workflow Constitution

The development workflow MUST follow this sequence:

1. **Write/Update Spec** → `@specs/features/*.md`
2. **Spec Analyst Validates** → Confirms clarity & completeness
3. **Backend Agent Implements API** → JWT, CRUD, DB integration
4. **Database Agent Validates Schema** → Ensures performance & correctness
5. **Auth Agent Implements JWT Flow** → Frontend + Backend compliance
6. **Frontend Agent Implements UI** → Consumes API with JWT, responsive pages
7. **Logging/Monitoring Agent** → Ensures observability
8. **Notification Agent** → Implements alerts (task-based notifications)
9. **QA Agent Validates Everything** → Reports issues with references to specifications
10. **Iteration** → If issues found, specs updated if needed, repeat process

**Gate Enforcement**: No phase can begin until the previous phase passes validation. The QA agent acts as the gatekeeper for phase transitions.

## Documentation & Reference Rules

1. All agents MUST reference specifications using `@specs/...` notation
2. Any deviation from specification MUST be documented in an Architecture Decision Record (ADR) and approved
3. `CLAUDE.md` in root, frontend, and backend MUST guide agent usage
4. Each agent output MUST be self-contained, testable, and spec-compliant
5. All API contracts MUST be documented in `/specs/contracts/` before implementation

**Documentation Standard**: All public APIs must have OpenAPI/Swagger documentation. All database schemas must have ER diagrams. All architectural decisions must have ADRs.

## Acceptance Rules

Before any feature is marked complete, ALL of the following MUST be true:

- ✅ All endpoints pass JWT validation and filtering by authenticated user
- ✅ Frontend pages only show authenticated user data
- ✅ Notifications and logs respect security & privacy rules
- ✅ QA reports are clear, actionable, and reference specific acceptance criteria
- ✅ Agents have NOT skipped steps in the workflow
- ✅ All tests pass (unit, integration, and contract tests where applicable)
- ✅ Code review completed by at least one other agent/developer
- ✅ Documentation updated to reflect changes

**Definition of Done**: A feature is done when it meets all acceptance criteria, passes all tests, has been deployed to staging, and has been validated by the QA agent against the original specification.

## Governance

### Amendment Procedure

1. Proposed amendments MUST be documented in an ADR
2. Amendments require approval from project maintainers
3. Approved amendments MUST include a migration plan for existing code
4. Constitution version MUST be incremented following semantic versioning:
   - **MAJOR**: Backward-incompatible governance/principle removals or redefinitions
   - **MINOR**: New principle/section added or materially expanded guidance
   - **PATCH**: Clarifications, wording improvements, typo fixes

### Compliance Review

- All pull requests and code reviews MUST verify compliance with this constitution
- Complexity that violates principles MUST be explicitly justified in the plan.md file
- The Spec Analyst agent is responsible for constitution compliance enforcement

### Versioning Policy

- Constitution changes require version bump and ratification date update
- All agents must reference the constitution version they comply with
- Breaking changes require a deprecation period of at least one sprint cycle

### Authority Hierarchy

1. **Constitution** (this document) supersedes all other practices
2. **Specifications** in `/specs/` define feature requirements
3. **Templates** in `.specify/templates/` provide structure
4. **Agent-specific guidance** in `CLAUDE.md` files provide runtime context

When conflicts arise, the higher-level document takes precedence.

**Version**: 1.0.0 | **Ratified**: 2026-01-11 | **Last Amended**: 2026-01-11
