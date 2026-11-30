// Core domain models for the Release & Hotfix Traceability Dashboard.
// These are intentionally decoupled from storage so the IndexedDB layer
// can later be swapped for a backend API.

export type ChangeType = 'Standard' | 'Hotfix';

export type PRStatus = 'Open' | 'Merged' | 'Closed' | 'Draft';

export type BranchName =
  | 'Development'
  | 'Testing'
  | 'Regression'
  | 'Sandbox'
  | 'Production-Hotfix'
  | 'Production';

export const STANDARD_BRANCHES: BranchName[] = [
  'Development',
  'Testing',
  'Regression',
  'Sandbox',
  'Production',
];

export const HOTFIX_BRANCHES: BranchName[] = [
  'Development',
  'Testing',
  'Regression',
  'Production-Hotfix',
  'Production',
];

export const ALL_BRANCHES: BranchName[] = [
  'Development',
  'Testing',
  'Regression',
  'Sandbox',
  'Production-Hotfix',
  'Production',
];

export type SyncStatus =
  | 'Not Started'
  | 'In Progress'
  | 'Pending'
  | 'Completed'
  | 'Failed'
  | 'Not Required';

export const SYNC_STATUSES: SyncStatus[] = [
  'Not Started',
  'In Progress',
  'Pending',
  'Completed',
  'Failed',
  'Not Required',
];

export type DeploymentStatus = 'Pending' | 'Deployed' | 'Failed' | 'Rolled Back';

export type DeploymentEnvironment = 'Sandbox' | 'Production';

export type OverallStatus =
  | 'Fully Synced'
  | 'Pending Backport'
  | 'In Progress'
  | 'Not Started'
  | 'Failed';

export type AgingStatus = 'Recent' | 'Attention Required' | 'Overdue' | 'Critical' | 'Synced';

export type FollowUpStatus = 'Pending' | 'Completed';

export interface Ticket {
  id: string;
  ticketId: string;
  jiraUrl: string;
  description: string;
  changeType: ChangeType;
  developer: string;
  createdAt: string; // ISO
  updatedAt: string; // ISO
  followUpDate: string | null; // ISO date
  notes: string;
  overallStatus: OverallStatus;
  isDemo?: boolean;
}

export interface PullRequest {
  id: string;
  ticketId: string; // FK -> Ticket.id
  prNumber: string;
  prTitle: string;
  prUrl: string;
  sourceBranch: string;
  targetBranch: BranchName;
  status: PRStatus;
  createdAt: string;
  mergedAt: string | null;
  notes: string;
}

export interface BranchSynchronization {
  id: string;
  ticketId: string; // FK -> Ticket.id
  branchName: BranchName;
  isRequired: boolean;
  status: SyncStatus;
  completedAt: string | null;
  notRequiredReason: string;
  notes: string;
}

export interface Deployment {
  id: string;
  ticketId: string; // FK -> Ticket.id
  environment: DeploymentEnvironment;
  deploymentStatus: DeploymentStatus;
  deploymentDate: string | null;
  releaseVersion: string;
  notes: string;
}

export interface ActivityLog {
  id: string;
  ticketId: string; // FK -> Ticket.id
  actionType: string;
  description: string;
  oldValue: string;
  newValue: string;
  timestamp: string;
  developer: string;
}

export interface FollowUpAction {
  id: string;
  ticketId: string; // FK -> Ticket.id
  branchName: BranchName | '';
  actionDescription: string;
  assignedTo: string;
  dueDate: string | null;
  status: FollowUpStatus;
  completedAt: string | null;
}

export interface AgingThresholds {
  recentMaxDays: number; // 0..n => Recent
  attentionMaxDays: number; // n+1..m => Attention Required
  overdueMaxDays: number; // m+1..k => Overdue, beyond => Critical
}

export interface Settings {
  id: 'settings';
  theme: 'light' | 'dark';
  agingThresholds: AgingThresholds;
  jiraBaseUrl: string;
  githubBaseUrl: string;
}

export const DEFAULT_SETTINGS: Settings = {
  id: 'settings',
  theme: 'light',
  agingThresholds: { recentMaxDays: 1, attentionMaxDays: 3, overdueMaxDays: 7 },
  jiraBaseUrl: 'https://jira.example.com/browse/',
  githubBaseUrl: 'https://github.com',
};

// A fully-hydrated ticket with all related records.
export interface TicketBundle {
  ticket: Ticket;
  prs: PullRequest[];
  branches: BranchSynchronization[];
  deployments: Deployment[];
  activities: ActivityLog[];
  followUps: FollowUpAction[];
}

// Derived view model used across the UI.
export interface TicketView extends TicketBundle {
  pendingBranches: BranchName[];
  completedBranches: BranchName[];
  notRequiredBranches: BranchName[];
  pendingPRCount: number;
  openPRCount: number;
  productionDeployment: Deployment | undefined;
  productionDeployedAt: string | null;
  daysPending: number | null;
  agingStatus: AgingStatus;
  isFullySynced: boolean;
  isHotfix: boolean;
}
