import type {
  ActivityLog,
  BranchName,
  BranchSynchronization,
  ChangeType,
  Deployment,
  FollowUpAction,
  PullRequest,
  Ticket,
} from '../types/models';
import { HOTFIX_BRANCHES, STANDARD_BRANCHES } from '../types/models';
import { uid } from '../utils/helpers';

function daysAgo(n: number, hour = 10): string {
  const d = new Date();
  d.setDate(d.getDate() - n);
  d.setHours(hour, 0, 0, 0);
  return d.toISOString();
}

function daysFromNow(n: number): string {
  const d = new Date();
  d.setDate(d.getDate() + n);
  d.setHours(0, 0, 0, 0);
  return d.toISOString();
}

interface SeedTicket {
  ticketId: string;
  description: string;
  changeType: ChangeType;
  developer: string;
  createdDaysAgo: number;
  followUpInDays: number | null;
  notes: string;
  prs: Array<{
    prNumber: string;
    prTitle: string;
    targetBranch: BranchName;
    sourceBranch: string;
    status: PullRequest['status'];
    createdDaysAgo: number;
    mergedDaysAgo: number | null;
  }>;
  branches: Array<{ branchName: BranchName; status: BranchSynchronization['status']; isRequired?: boolean; reason?: string }>;
  deployments: Array<{ environment: Deployment['environment']; status: Deployment['deploymentStatus']; daysAgo: number | null; version: string }>;
  followUps?: Array<{ branchName: BranchName | ''; description: string; dueInDays: number; status: FollowUpAction['status'] }>;
}

const SEEDS: SeedTicket[] = [
  {
    ticketId: 'MDMF-30792',
    description: 'Fix null pointer in payment reconciliation batch job',
    changeType: 'Standard',
    developer: 'Priya Sharma',
    createdDaysAgo: 12,
    followUpInDays: 2,
    notes: 'Standard fix flowing through the normal pipeline.',
    prs: [
      { prNumber: '4821', prTitle: 'MDMF-30792: guard null account in reconciliation', targetBranch: 'Development', sourceBranch: 'feature/MDMF-30792', status: 'Merged', createdDaysAgo: 11, mergedDaysAgo: 10 },
      { prNumber: '4830', prTitle: 'MDMF-30792: merge to testing', targetBranch: 'Testing', sourceBranch: 'development', status: 'Merged', createdDaysAgo: 9, mergedDaysAgo: 8 },
      { prNumber: '4844', prTitle: 'MDMF-30792: merge to regression', targetBranch: 'Regression', sourceBranch: 'testing', status: 'Merged', createdDaysAgo: 7, mergedDaysAgo: 6 },
    ],
    branches: [
      { branchName: 'Development', status: 'Completed' },
      { branchName: 'Testing', status: 'Completed' },
      { branchName: 'Regression', status: 'Completed' },
      { branchName: 'Sandbox', status: 'Completed' },
      { branchName: 'Production', status: 'Pending' },
    ],
    deployments: [
      { environment: 'Sandbox', status: 'Deployed', daysAgo: 4, version: 'v2024.11.3' },
      { environment: 'Production', status: 'Pending', daysAgo: null, version: '' },
    ],
  },
  {
    ticketId: 'MDMF-30853',
    description: 'Hotfix: incorrect tax rounding on invoice export',
    changeType: 'Hotfix',
    developer: 'Arjun Mehta',
    createdDaysAgo: 6,
    followUpInDays: -1,
    notes: 'Critical customer-facing rounding bug. Deployed to prod via hotfix release.',
    prs: [
      { prNumber: '4901', prTitle: 'MDMF-30853: fix tax rounding', targetBranch: 'Development', sourceBranch: 'hotfix/MDMF-30853', status: 'Merged', createdDaysAgo: 6, mergedDaysAgo: 6 },
      { prNumber: '4902', prTitle: 'MDMF-30853: hotfix to production-hotfix', targetBranch: 'Production-Hotfix', sourceBranch: 'hotfix/MDMF-30853', status: 'Merged', createdDaysAgo: 6, mergedDaysAgo: 5 },
    ],
    branches: [
      { branchName: 'Development', status: 'Completed' },
      { branchName: 'Testing', status: 'Pending' },
      { branchName: 'Regression', status: 'Pending' },
      { branchName: 'Production-Hotfix', status: 'Completed' },
      { branchName: 'Production', status: 'Completed' },
    ],
    deployments: [
      { environment: 'Production', status: 'Deployed', daysAgo: 5, version: 'hotfix-2024.11.5' },
    ],
    followUps: [
      { branchName: 'Testing', description: 'Create backport PR to Testing', dueInDays: -1, status: 'Pending' },
      { branchName: 'Regression', description: 'Create backport PR to Regression', dueInDays: 1, status: 'Pending' },
    ],
  },
  {
    ticketId: 'MDMF-30871',
    description: 'Hotfix: session timeout too aggressive on mobile',
    changeType: 'Hotfix',
    developer: 'Priya Sharma',
    createdDaysAgo: 10,
    followUpInDays: -3,
    notes: 'Deployed 9 days ago, still not backported to Testing/Regression.',
    prs: [
      { prNumber: '4915', prTitle: 'MDMF-30871: extend session timeout', targetBranch: 'Production-Hotfix', sourceBranch: 'hotfix/MDMF-30871', status: 'Merged', createdDaysAgo: 10, mergedDaysAgo: 9 },
      { prNumber: '4920', prTitle: 'MDMF-30871: backport to testing', targetBranch: 'Testing', sourceBranch: 'production-hotfix', status: 'Open', createdDaysAgo: 3, mergedDaysAgo: null },
    ],
    branches: [
      { branchName: 'Development', status: 'Completed' },
      { branchName: 'Testing', status: 'In Progress' },
      { branchName: 'Regression', status: 'Pending' },
      { branchName: 'Production-Hotfix', status: 'Completed' },
      { branchName: 'Production', status: 'Completed' },
    ],
    deployments: [
      { environment: 'Production', status: 'Deployed', daysAgo: 9, version: 'hotfix-2024.11.2' },
    ],
    followUps: [
      { branchName: 'Testing', description: 'Merge open backport PR #4920 to Testing', dueInDays: -2, status: 'Pending' },
      { branchName: 'Regression', description: 'Create backport PR to Regression', dueInDays: -2, status: 'Pending' },
    ],
  },
  {
    ticketId: 'MDMF-30890',
    description: 'Hotfix: broken CSV delimiter in report download',
    changeType: 'Hotfix',
    developer: 'Neha Kapoor',
    createdDaysAgo: 2,
    followUpInDays: 3,
    notes: 'Fresh hotfix, just deployed.',
    prs: [
      { prNumber: '4930', prTitle: 'MDMF-30890: fix CSV delimiter', targetBranch: 'Production-Hotfix', sourceBranch: 'hotfix/MDMF-30890', status: 'Merged', createdDaysAgo: 2, mergedDaysAgo: 1 },
    ],
    branches: [
      { branchName: 'Development', status: 'Completed' },
      { branchName: 'Testing', status: 'Pending' },
      { branchName: 'Regression', status: 'Pending' },
      { branchName: 'Production-Hotfix', status: 'Completed' },
      { branchName: 'Production', status: 'Completed' },
    ],
    deployments: [
      { environment: 'Production', status: 'Deployed', daysAgo: 1, version: 'hotfix-2024.11.6' },
    ],
    followUps: [
      { branchName: 'Testing', description: 'Create backport PR to Testing', dueInDays: 2, status: 'Pending' },
    ],
  },
  {
    ticketId: 'MDMF-30812',
    description: 'Hotfix: audit log missing user id on delete events',
    changeType: 'Hotfix',
    developer: 'Arjun Mehta',
    createdDaysAgo: 20,
    followUpInDays: null,
    notes: 'Fully backported and closed out.',
    prs: [
      { prNumber: '4860', prTitle: 'MDMF-30812: audit log user id', targetBranch: 'Production-Hotfix', sourceBranch: 'hotfix/MDMF-30812', status: 'Merged', createdDaysAgo: 20, mergedDaysAgo: 19 },
      { prNumber: '4865', prTitle: 'MDMF-30812: backport testing', targetBranch: 'Testing', sourceBranch: 'production-hotfix', status: 'Merged', createdDaysAgo: 18, mergedDaysAgo: 17 },
      { prNumber: '4866', prTitle: 'MDMF-30812: backport regression', targetBranch: 'Regression', sourceBranch: 'production-hotfix', status: 'Merged', createdDaysAgo: 18, mergedDaysAgo: 16 },
    ],
    branches: [
      { branchName: 'Development', status: 'Completed' },
      { branchName: 'Testing', status: 'Completed' },
      { branchName: 'Regression', status: 'Completed' },
      { branchName: 'Production-Hotfix', status: 'Completed' },
      { branchName: 'Production', status: 'Completed' },
    ],
    deployments: [
      { environment: 'Production', status: 'Deployed', daysAgo: 19, version: 'hotfix-2024.10.28' },
    ],
  },
  {
    ticketId: 'MDMF-30905',
    description: 'Add bulk export option to customer list',
    changeType: 'Standard',
    developer: 'Neha Kapoor',
    createdDaysAgo: 3,
    followUpInDays: 5,
    notes: 'Feature work in progress.',
    prs: [
      { prNumber: '4940', prTitle: 'MDMF-30905: bulk export UI', targetBranch: 'Development', sourceBranch: 'feature/MDMF-30905', status: 'Open', createdDaysAgo: 2, mergedDaysAgo: null },
    ],
    branches: [
      { branchName: 'Development', status: 'In Progress' },
      { branchName: 'Testing', status: 'Not Started' },
      { branchName: 'Regression', status: 'Not Started' },
      { branchName: 'Sandbox', status: 'Not Started' },
      { branchName: 'Production', status: 'Not Started' },
    ],
    deployments: [],
  },
];

export interface SeedData {
  tickets: Ticket[];
  prs: PullRequest[];
  branches: BranchSynchronization[];
  deployments: Deployment[];
  activities: ActivityLog[];
  followUps: FollowUpAction[];
}

export function buildSeedData(): SeedData {
  const tickets: Ticket[] = [];
  const prs: PullRequest[] = [];
  const branches: BranchSynchronization[] = [];
  const deployments: Deployment[] = [];
  const activities: ActivityLog[] = [];
  const followUps: FollowUpAction[] = [];

  for (const seed of SEEDS) {
    const ticketId = uid('tkt_');
    const createdAt = daysAgo(seed.createdDaysAgo);
    const updatedAt = daysAgo(Math.max(0, seed.createdDaysAgo - 1));
    tickets.push({
      id: ticketId,
      ticketId: seed.ticketId,
      jiraUrl: `https://jira.example.com/browse/${seed.ticketId}`,
      description: seed.description,
      changeType: seed.changeType,
      developer: seed.developer,
      createdAt,
      updatedAt,
      followUpDate: seed.followUpInDays == null ? null : daysFromNow(seed.followUpInDays),
      notes: seed.notes,
      overallStatus: 'In Progress',
      isDemo: true,
    });

    activities.push({
      id: uid('act_'),
      ticketId,
      actionType: 'Ticket Created',
      description: `Ticket ${seed.ticketId} created`,
      oldValue: '',
      newValue: seed.changeType,
      timestamp: createdAt,
      developer: seed.developer,
    });

    for (const pr of seed.prs) {
      const prId = uid('pr_');
      prs.push({
        id: prId,
        ticketId,
        prNumber: pr.prNumber,
        prTitle: pr.prTitle,
        prUrl: `https://github.com/example/repo/pull/${pr.prNumber}`,
        sourceBranch: pr.sourceBranch,
        targetBranch: pr.targetBranch,
        status: pr.status,
        createdAt: daysAgo(pr.createdDaysAgo),
        mergedAt: pr.mergedDaysAgo == null ? null : daysAgo(pr.mergedDaysAgo),
        notes: '',
      });
      activities.push({
        id: uid('act_'),
        ticketId,
        actionType: 'PR Created',
        description: `PR #${pr.prNumber} created targeting ${pr.targetBranch}`,
        oldValue: '',
        newValue: pr.status,
        timestamp: daysAgo(pr.createdDaysAgo),
        developer: seed.developer,
      });
      if (pr.mergedDaysAgo != null) {
        activities.push({
          id: uid('act_'),
          ticketId,
          actionType: 'PR Merged',
          description: `PR #${pr.prNumber} merged into ${pr.targetBranch}`,
          oldValue: 'Open',
          newValue: 'Merged',
          timestamp: daysAgo(pr.mergedDaysAgo),
          developer: seed.developer,
        });
      }
    }

    const branchList = seed.changeType === 'Hotfix' ? HOTFIX_BRANCHES : STANDARD_BRANCHES;
    for (const branchName of branchList) {
      const found = seed.branches.find((b) => b.branchName === branchName);
      branches.push({
        id: uid('br_'),
        ticketId,
        branchName,
        isRequired: found?.isRequired ?? true,
        status: found?.status ?? 'Not Started',
        completedAt: found?.status === 'Completed' ? daysAgo(1) : null,
        notRequiredReason: found?.reason ?? '',
        notes: '',
      });
    }

    for (const dep of seed.deployments) {
      deployments.push({
        id: uid('dep_'),
        ticketId,
        environment: dep.environment,
        deploymentStatus: dep.status,
        deploymentDate: dep.daysAgo == null ? null : daysAgo(dep.daysAgo),
        releaseVersion: dep.version,
        notes: '',
      });
      if (dep.status === 'Deployed' && dep.daysAgo != null) {
        activities.push({
          id: uid('act_'),
          ticketId,
          actionType: 'Deployed',
          description: `Deployed to ${dep.environment} (${dep.version})`,
          oldValue: 'Pending',
          newValue: 'Deployed',
          timestamp: daysAgo(dep.daysAgo),
          developer: seed.developer,
        });
      }
    }

    for (const fu of seed.followUps ?? []) {
      followUps.push({
        id: uid('fu_'),
        ticketId,
        branchName: fu.branchName,
        actionDescription: fu.description,
        assignedTo: seed.developer,
        dueDate: daysFromNow(fu.dueInDays),
        status: fu.status,
        completedAt: null,
      });
    }
  }

  return { tickets, prs, branches, deployments, activities, followUps };
}
