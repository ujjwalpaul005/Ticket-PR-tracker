# Developer Release & Hotfix Traceability Dashboard

A locally hosted dashboard that answers one question:

> **Which production hotfixes have I not yet propagated to Testing and Regression?**

It tracks tickets, their pull requests, branch synchronization across the release
pipeline, deployments, follow-up actions and a full activity history — all stored
in the browser via IndexedDB (no backend required).

---

## Quick start

```bash
cd app
npm install
npm run dev      # http://127.0.0.1:5173
```

Production build:

```bash
npm run build    # tsc -b && vite build  -> dist/
npm run preview  # serve the built bundle
```

> Requires Node 18+. The project pins **Vite 5.x** because Vite 6/7 need Node 20+.

---

## Feature map

### Priority 1 — Hotfix Tracker (`/hotfixes`)
- Every hotfix ticket with a deployed Production branch, sorted by age.
- Per-hotfix branch progression visualization (Development → Testing → Regression →
  Production-Hotfix → Production) with color-coded states.
- Sync status chips, PR chips per branch, and a one-click **Add Backport PR** action.
- Filters for developer, pending branch, aging status and free-text search.

### Priority 2 — Hotfix Aging Monitor (`/aging`)
- Highlights the oldest unresolved hotfix.
- Table of all outstanding hotfixes with age in days, aging bucket
  (On Track / Warning / Critical) and critical rows visually emphasized.
- Thresholds are configurable in Settings.

### Pending Actions (`/actions`)
- Auto-detected gaps: missing backport PRs, unmerged PRs, unsynced required branches.
- Follow-up action tabs: Overdue / Due Today / Upcoming / Pending / Completed,
  with inline complete/reopen toggling.

### Overview (`/`)
- Eight clickable summary cards (total tickets, PRs, standard, hotfixes,
  pending backports, fully synced, overdue, pending actions) that deep-link into
  pre-filtered views.
- Outstanding hotfix list for at-a-glance triage.

### Tickets (`/tickets`)
- 15-column table with search, type / pending-branch / sync-status / developer /
  aging filters and multiple sort orders.
- Create, edit and delete tickets (delete cascades to PRs, branches, deployments,
  follow-ups and logs).

### Ticket Detail (`/tickets/:id`)
- Ticket metadata, sync status, aging and notes.
- Branch synchronization controls: status, required flag and reason per branch.
- Pull requests grouped by target branch with add / edit / delete.
- Editable deployments, follow-up actions and a chronological activity timeline.

### Activity History (`/activity`)
- Filterable audit log of every create / update / delete across the app.

### Settings (`/settings`)
- Aging thresholds (warning / critical days).
- Jira base URL and repository URL templates.
- Export: full JSON backup, tickets CSV, pull requests CSV.
- Import: JSON backup with validation.
- Reset to demo data, or wipe all data.

### Theming
- Light and dark Material UI themes, toggled from the app bar and persisted.

---

## Architecture

```
src/
  types/models.ts        Domain types, branch definitions, default settings
  storage/
    repository.ts        IndexedDB wrapper + Repository interface
    seed.ts              Realistic demo dataset (6 tickets, 12 PRs)
    dataService.ts       High-level data operations + activity logging
  logic/sync.ts          Pure business rules (sync, aging, sorting, search)
  state/AppContext.tsx   React context: loading, views, settings, mutations
  components/            Layout, BranchFlow, StatusChips, dialogs
  pages/                 Overview, Tickets, TicketDetail, HotfixTracker,
                         AgingMonitor, PendingActions, ActivityHistory, Settings
  utils/helpers.ts       Dates, CSV, downloads, ids
  theme.ts               Light/dark MUI theme factory
```

**Data flow:** `Repository` (IndexedDB) → `dataService` → `AppContext` →
pages. All derived state (sync status, aging, pending branches) is computed in
`logic/sync.ts` from raw records, so the UI never stores duplicated truth.

**Branch rules:** a branch counts as synchronized only when every PR targeting it
is `Merged` (or the branch is marked not required). A hotfix is *outstanding* when
Production is deployed but at least one required branch is still unsynced.

**Persistence:** everything lives in IndexedDB database `release-traceability-db`
(stores: `tickets`, `pullRequests`, `branchSynchronizations`, `deployments`,
`activityLogs`, `followUpActions`, `settings`). Changes survive refresh and
browser restarts. Use Settings → Export JSON for a portable backup.

---

## Demo data

On first load the app seeds six tickets covering the interesting cases:

| Ticket | Type | Scenario |
| --- | --- | --- |
| MDMF-30792 | Standard | Production pending |
| MDMF-30853 | Hotfix | Deployed 5 days ago, Testing + Regression pending |
| MDMF-30871 | Hotfix | 9 days pending, Critical, open Testing PR |
| MDMF-30890 | Hotfix | Deployed 1 day ago |
| MDMF-30812 | Hotfix | Fully synchronized |
| MDMF-30905 | Standard | In progress |

Reset anytime from Settings → *Reset demo data*.
