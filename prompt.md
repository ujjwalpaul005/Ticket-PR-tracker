# Project: Developer Release & Hotfix Traceability Dashboard

## 1. Objective

Build a fully functional, interactive, locally hosted developer dashboard to track Jira tickets, Pull Requests (PRs), code changes, and branch synchronization across different environments.

The primary objective is to ensure that no production hotfix or code change is forgotten during synchronization with Development, Testing, and Regression branches.

The dashboard should provide complete visibility into:
- Jira tickets and associated PRs.
- Changes merged into each branch.
- Production hotfixes and deployments.
- Pending backports and synchronization.
- Overdue follow-up actions.
- Complete ticket and PR activity history.

## 2. Existing Git Workflow

### Standard workflow

Development → Testing → Regression → Sandbox → Production

- PRs are created and merged up to Regression.
- Regression-to-Sandbox deployment happens through an automated GitHub Action on release.
- Sandbox-to-Production deployment happens through another automated GitHub Action on release.

### Hotfix workflow

Development → Production-Hotfix → Production

- Hotfixes are merged directly into Production-Hotfix through PRs.
- Production deployment happens through the hotfix release process.
- These changes are not automatically propagated to Testing and Regression.

### Core problem

Developers sometimes forget to create follow-up PRs to synchronize production hotfixes with Testing and Regression because they move on to other development tasks.

The dashboard must solve this visibility problem.

## 3. Dashboard Overview

Create a modern dashboard with these summary cards:

- Total Tickets
- Total PRs
- Standard Changes
- Production Hotfixes
- Pending Backports
- Fully Synchronized
- Overdue Hotfixes
- Pending Actions

Every card should be clickable and filter the corresponding records.

## 4. Navigation

Create a sidebar with:

1. Overview
2. All Tickets
3. Hotfix Tracker
4. Hotfix Aging Monitor
5. Pending Actions
6. Activity History
7. Settings

## 5. Ticket & PR Tracking

Create a searchable, sortable, and filterable ticket table.

Columns:

| Field | Description |
|---|---|
| Ticket ID | Jira ID, e.g. MDMF-30853 |
| Description | Ticket summary |
| Change Type | Standard / Hotfix |
| Developer | Responsible developer |
| Development | PR status |
| Testing | PR status |
| Regression | PR status |
| Production-Hotfix | PR status |
| Production | Deployment status |
| Sync Status | Overall synchronization status |
| Created Date | Tracking creation date |
| Last Updated | Last modification |
| Follow-up Date | Expected synchronization date |
| Actions | View / Edit / Delete |

Support multiple PRs against the same branch.

Every PR should have:
- PR title
- PR number
- PR URL
- Source branch
- Target branch
- PR status (Open / Merged / Closed / Draft)
- Creation date
- Merge date
- Notes

## 6. Hotfix Tracker

This is the highest-priority feature.

Whenever a ticket is categorized as Hotfix and merged into Production-Hotfix, track all required downstream synchronization activities.

Example:

| Branch | Status |
|---|---|
| Development | Completed |
| Testing | Pending |
| Regression | Pending |
| Production-Hotfix | Merged |
| Production | Deployed |

Display a warning:

"Production hotfix is deployed, but changes are still pending in Testing and Regression."

Features:
- Add backport PRs.
- Update branch synchronization status.
- Add multiple PRs per branch.
- Set branches as Not Required with a reason.
- Track synchronization completion independently.
- Display outstanding branches prominently.

A hotfix must remain visible until all required branches are synchronized or explicitly marked Not Required.

## 7. Hotfix Aging Monitor

Implement a dedicated monitoring section to identify forgotten production hotfixes.

Calculate the age of a hotfix from its Production deployment date until all required branches are synchronized.

Display:

- Ticket ID
- Description
- Production deployment date
- Days pending synchronization
- Number of pending branches
- Number of pending backport PRs
- Responsible developer
- Follow-up date
- Aging status

Use configurable aging thresholds:

| Age | Status |
|---|---|
| 0–1 days | Recent |
| 2–3 days | Attention Required |
| 4–7 days | Overdue |
| More than 7 days | Critical |

These thresholds should be configurable in Settings.

Provide:
- Sort by oldest hotfix first.
- Filter by developer.
- Filter by aging status.
- Filter by pending branch.
- Highlight critical hotfixes.
- Show the oldest unresolved hotfix prominently.

The aging calculation should use the Production deployment timestamp, not the ticket creation date.

Stop the aging counter when all required branches are synchronized.

## 8. Pending Actions

Create a dedicated action center.

Automatically identify:

- Production hotfixes not synchronized with Testing.
- Production hotfixes not synchronized with Regression.
- Missing backport PRs.
- Open backport PRs.
- PRs requiring review or merge.
- Follow-ups past their due date.
- Tickets with incomplete branch synchronization.

Provide filters:
- Overdue
- Due Today
- Upcoming
- Pending
- Completed

Allow developers to update actions directly from this section.

## 9. Ticket Details View

When selecting a ticket, display:

### Ticket Information
- Jira ticket ID with clickable Jira URL.
- Description.
- Change type.
- Developer.
- Creation date.
- Notes.

### PR Information
Display all associated PRs grouped by target branch.

Each PR should have a clickable GitHub URL and its current status.

### Branch Synchronization

Show a visual branch progression diagram:

Development → Testing → Regression → Sandbox → Production

For hotfixes, additionally display:

Development → Production-Hotfix → Production

Clearly distinguish:
- Completed
- Pending
- In Progress
- Not Required
- Failed

### Activity Timeline

Example:

- 25 Nov: Development PR created.
- 25 Nov: Hotfix PR merged into Production-Hotfix.
- 26 Nov: Deployed to Production.
- 26 Nov: Testing synchronization pending.
- 27 Nov: Regression PR created.
- 28 Nov: Testing PR merged.
- 29 Nov: Regression PR merged.
- 29 Nov: Fully synchronized.

Record every status change in the activity history.

## 10. Add / Edit Ticket

Create an interactive form containing:

- Jira Ticket ID
- Jira URL
- Description
- Change Type (Standard / Hotfix)
- Developer Name
- Production Deployment Status
- Production Deployment Date
- Follow-up Date
- Notes
- Required branches

Allow PRs to be added separately to each ticket.

Do not limit a ticket to one PR per branch.

Allow users to add, edit, and delete PR records independently.

## 11. Data Architecture

IMPORTANT: Design the application using a scalable relational-style data model rather than storing all PR and branch information directly inside a single ticket record.

Use the following logical structure:

### Ticket

Represents a Jira issue.

Fields:
- id
- ticketId
- jiraUrl
- description
- changeType
- developer
- createdAt
- updatedAt
- followUpDate
- notes
- overallStatus

### PullRequest

Represents an individual PR.

Fields:
- id
- ticketId (foreign key)
- prNumber
- prTitle
- prUrl
- sourceBranch
- targetBranch
- status
- createdAt
- mergedAt
- notes

A ticket can have multiple PR records, including multiple PRs targeting the same branch.

### BranchSynchronization

Tracks the synchronization requirement and completion status for each ticket and branch.

Fields:
- id
- ticketId (foreign key)
- branchName
- isRequired
- status
- completedAt
- notRequiredReason
- notes

Supported statuses:
- Not Started
- In Progress
- Pending
- Completed
- Failed
- Not Required

### Deployment

Tracks deployment information separately from PRs.

Fields:
- id
- ticketId (foreign key)
- environment
- deploymentStatus
- deploymentDate
- releaseVersion
- notes

Environments:
- Sandbox
- Production

### ActivityLog

Stores the complete history of changes.

Fields:
- id
- ticketId (foreign key)
- actionType
- description
- oldValue
- newValue
- timestamp
- developer

### FollowUpAction

Tracks individual follow-up tasks.

Fields:
- id
- ticketId (foreign key)
- branchName
- actionDescription
- assignedTo
- dueDate
- status
- completedAt

### Architecture relationship

Ticket → Multiple PullRequests

Ticket → Multiple BranchSynchronizations

Ticket → Multiple Deployments

Ticket → Multiple ActivityLogs

Ticket → Multiple FollowUpActions

Keep these models modular and independent.

### Important synchronization logic

1. A branch is considered synchronized only when all required PRs targeting that branch are explicitly marked Merged.
2. A PR URL alone must never indicate successful synchronization.
3. A closed PR without merging must not count as completed.
4. Multiple backport attempts must be supported.
5. A branch marked Not Required must have an optional explanation.
6. A ticket is Fully Synced only when every required branch is Completed.
7. Production deployment and branch synchronization are separate states.
8. Historical PRs and synchronization attempts must never be silently overwritten.

## 12. Hotfix Aging Calculation

Calculate:

Days Pending = Current Date − Production Deployment Date

For tickets with incomplete synchronization:

- Show the number of elapsed days.
- Show which branches are pending.
- Show how many PRs remain unmerged.
- Highlight overdue items.

When all required branches are synchronized:
- Set overall synchronization status to Fully Synced.
- Stop the aging counter.
- Retain the complete historical aging information.

Handle timezone and date calculations consistently.

## 13. UI / UX Design

Design inspiration:
- GitHub
- Linear
- Jira

Technology:
- React
- TypeScript
- Material UI
- Lucide Icons

Requirements:
- Modern developer-focused interface.
- Sidebar navigation.
- Responsive design.
- Light and dark themes.
- Compact, readable data tables.
- Colored status chips.
- Interactive dashboard cards.
- Branch progression visualization.
- Ticket activity timeline.
- Clear distinction between Standard and Hotfix records.

Avoid unnecessary animations and excessive whitespace.

## 14. Local Storage & Persistence

Initially, build a completely local browser application.

Requirements:
- Use IndexedDB for structured, persistent data storage.
- Keep the application usable without a backend.
- Persist all changes after browser refresh and reopening.
- Include demo/sample records.
- Support JSON export and import.
- Support CSV export for ticket and PR data.
- Include confirmation before deleting records.
- Handle invalid imported data gracefully.

Keep the storage layer abstracted behind repository/service interfaces so it can later be replaced with a backend API.

Do not implement Jira or GitHub API integration in the initial version.

## 15. Search & Filtering

Implement global search supporting:
- Jira Ticket ID
- PR Number
- PR Title
- Developer
- Description

Filters:
- Standard / Hotfix
- Branch
- PR Status
- Synchronization Status
- Deployment Status
- Developer
- Aging Status
- Follow-up Date

Support sorting by:
- Oldest hotfix
- Newest ticket
- Last updated
- Follow-up date
- Pending synchronization count

## 16. Sample Demo Data

Create realistic sample records.

### Example 1: Standard Fix

Ticket: MDMF-30792

- Type: Standard
- Development: Merged
- Testing: Merged
- Regression: Merged
- Sandbox: Deployed
- Production: Pending
- Sync Status: In Progress

### Example 2: Production Hotfix

Ticket: MDMF-30853

- Type: Hotfix
- Production-Hotfix: Merged
- Production: Deployed
- Testing: Pending
- Regression: Pending
- Sync Status: Pending Backport

This ticket should appear immediately in:
- Hotfix Tracker
- Hotfix Aging Monitor
- Pending Actions

Make the demo records editable and deletable.

Clearly label sample data as demo data.

## 17. Future Enhancements

Keep the architecture integration-ready for:

- Jira REST API integration.
- GitHub REST API integration.
- Automatic PR status synchronization.
- Automatic hotfix detection.
- GitHub webhooks.
- Automated backport reminders.
- Email/notification integration.
- Multi-developer shared dashboard.
- Deployment pipeline integration.

These are future enhancements, not mandatory for the initial release.

## 18. Expected Deliverable

Build a complete, functional local browser application, not just a static UI mockup.

The following must actually work:

- Dashboard summaries.
- Ticket CRUD operations.
- Multiple PR management.
- Branch synchronization tracking.
- Hotfix Aging Monitor.
- Pending Actions.
- Search and filters.
- Activity history.
- IndexedDB persistence.
- CSV/JSON export and import.
- Light and dark themes.

### Development priorities

Priority 1: Hotfix Tracker and synchronization visibility.

Priority 2: Hotfix Aging Monitor and Pending Actions.

Priority 3: Ticket and PR management.

Priority 4: Activity history and reporting.

Priority 5: Export/import and UI refinements.

Start by implementing the complete frontend with realistic demo data and local persistence.

Build the application modularly, with a clean separation between UI components, business logic, data models, and storage services.

The final result should help a developer answer one important question immediately:

**"Which production hotfixes have I not yet propagated to Testing and Regression?"**