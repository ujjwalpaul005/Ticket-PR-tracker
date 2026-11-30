import type {
  ActivityLog,
  BranchName,
  BranchSynchronization,
  Deployment,
  FollowUpAction,
  PullRequest,
  Settings,
  Ticket,
  TicketBundle,
} from '../types/models';
import { DEFAULT_SETTINGS, HOTFIX_BRANCHES, STANDARD_BRANCHES } from '../types/models';
import { repository, STORES } from './repository';
import { buildSeedData } from './seed';
import { nowISO, uid } from '../utils/helpers';

export interface AppData {
  tickets: Ticket[];
  prs: PullRequest[];
  branches: BranchSynchronization[];
  deployments: Deployment[];
  activities: ActivityLog[];
  followUps: FollowUpAction[];
  settings: Settings;
}

export async function loadAll(): Promise<AppData> {
  const [tickets, prs, branches, deployments, activities, followUps, settingsArr] =
    await Promise.all([
      repository.getAll<Ticket>(STORES.tickets),
      repository.getAll<PullRequest>(STORES.prs),
      repository.getAll<BranchSynchronization>(STORES.branches),
      repository.getAll<Deployment>(STORES.deployments),
      repository.getAll<ActivityLog>(STORES.activities),
      repository.getAll<FollowUpAction>(STORES.followUps),
      repository.getAll<Settings>(STORES.settings),
    ]);
  return {
    tickets,
    prs,
    branches,
    deployments,
    activities,
    followUps,
    settings: settingsArr[0] ?? DEFAULT_SETTINGS,
  };
}

export async function isSeeded(): Promise<boolean> {
  const tickets = await repository.getAll<Ticket>(STORES.tickets);
  return tickets.length > 0;
}

let seedingPromise: Promise<void> | null = null;

export async function seedIfEmpty(): Promise<void> {
  if (seedingPromise) return seedingPromise;
  seedingPromise = (async () => {
    if (await isSeeded()) return;
    const seed = buildSeedData();
  await repository.putMany(STORES.tickets, seed.tickets);
  await repository.putMany(STORES.prs, seed.prs);
  await repository.putMany(STORES.branches, seed.branches);
  await repository.putMany(STORES.deployments, seed.deployments);
  await repository.putMany(STORES.activities, seed.activities);
  await repository.putMany(STORES.followUps, seed.followUps);
  await repository.put(STORES.settings, DEFAULT_SETTINGS);
  })();
  return seedingPromise;
}

export async function resetToSeed(): Promise<void> {
  seedingPromise = null;
  await repository.clearAll();
  await seedIfEmpty();
}

export async function clearAllData(): Promise<void> {
  await repository.clearAll();
  await repository.put(STORES.settings, DEFAULT_SETTINGS);
}

export function bundleFor(ticket: Ticket, data: AppData): TicketBundle {
  return {
    ticket,
    prs: data.prs.filter((p) => p.ticketId === ticket.id),
    branches: data.branches.filter((b) => b.ticketId === ticket.id),
    deployments: data.deployments.filter((d) => d.ticketId === ticket.id),
    activities: data.activities
      .filter((a) => a.ticketId === ticket.id)
      .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()),
    followUps: data.followUps.filter((f) => f.ticketId === ticket.id),
  };
}

export async function logActivity(
  ticketId: string,
  actionType: string,
  description: string,
  developer: string,
  oldValue = '',
  newValue = '',
): Promise<void> {
  const log: ActivityLog = {
    id: uid('act_'),
    ticketId,
    actionType,
    description,
    oldValue,
    newValue,
    timestamp: nowISO(),
    developer,
  };
  await repository.put(STORES.activities, log);
}

export interface TicketInput {
  ticketId: string;
  jiraUrl: string;
  description: string;
  changeType: Ticket['changeType'];
  developer: string;
  followUpDate: string | null;
  notes: string;
  requiredBranches: BranchName[];
}

export async function createTicket(input: TicketInput): Promise<Ticket> {
  const now = nowISO();
  const ticket: Ticket = {
    id: uid('tkt_'),
    ticketId: input.ticketId,
    jiraUrl: input.jiraUrl,
    description: input.description,
    changeType: input.changeType,
    developer: input.developer,
    createdAt: now,
    updatedAt: now,
    followUpDate: input.followUpDate,
    notes: input.notes,
    overallStatus: 'Not Started',
  };
  await repository.put(STORES.tickets, ticket);

  const branchList = input.changeType === 'Hotfix' ? HOTFIX_BRANCHES : STANDARD_BRANCHES;
  const branches: BranchSynchronization[] = branchList.map((branchName) => ({
    id: uid('br_'),
    ticketId: ticket.id,
    branchName,
    isRequired: input.requiredBranches.includes(branchName),
    status: 'Not Started',
    completedAt: null,
    notRequiredReason: '',
    notes: '',
  }));
  await repository.putMany(STORES.branches, branches);

  if (input.changeType === 'Hotfix') {
    const prod: Deployment = {
      id: uid('dep_'),
      ticketId: ticket.id,
      environment: 'Production',
      deploymentStatus: 'Pending',
      deploymentDate: null,
      releaseVersion: '',
      notes: '',
    };
    await repository.put(STORES.deployments, prod);
  }

  await logActivity(ticket.id, 'Ticket Created', `Ticket ${ticket.ticketId} created`, input.developer);
  return ticket;
}

export async function updateTicket(
  ticket: Ticket,
  input: TicketInput,
  developer: string,
): Promise<Ticket> {
  const updated: Ticket = {
    ...ticket,
    ticketId: input.ticketId,
    jiraUrl: input.jiraUrl,
    description: input.description,
    changeType: input.changeType,
    developer: input.developer,
    followUpDate: input.followUpDate,
    notes: input.notes,
    updatedAt: nowISO(),
  };
  await repository.put(STORES.tickets, updated);
  await logActivity(
    ticket.id,
    'Ticket Updated',
    `Ticket ${updated.ticketId} details updated`,
    developer,
  );
  return updated;
}

export async function deleteTicket(ticketId: string): Promise<void> {
  await repository.delete(STORES.tickets, ticketId);
  await repository.deleteByTicket(STORES.prs, ticketId);
  await repository.deleteByTicket(STORES.branches, ticketId);
  await repository.deleteByTicket(STORES.deployments, ticketId);
  await repository.deleteByTicket(STORES.activities, ticketId);
  await repository.deleteByTicket(STORES.followUps, ticketId);
}

export async function savePR(pr: PullRequest, developer: string, isNew: boolean): Promise<void> {
  await repository.put(STORES.prs, pr);
  await logActivity(
    pr.ticketId,
    isNew ? 'PR Created' : 'PR Updated',
    `PR #${pr.prNumber} (${pr.targetBranch}) ${isNew ? 'created' : 'updated'} — status ${pr.status}`,
    developer,
    '',
    pr.status,
  );
  await touchTicket(pr.ticketId);
}

export async function deletePR(pr: PullRequest, developer: string): Promise<void> {
  await repository.delete(STORES.prs, pr.id);
  await logActivity(
    pr.ticketId,
    'PR Deleted',
    `PR #${pr.prNumber} (${pr.targetBranch}) deleted`,
    developer,
  );
  await touchTicket(pr.ticketId);
}

export async function saveBranch(
  branch: BranchSynchronization,
  oldStatus: string,
  developer: string,
): Promise<void> {
  const updated: BranchSynchronization = {
    ...branch,
    completedAt:
      branch.status === 'Completed' ? branch.completedAt ?? nowISO() : null,
  };
  await repository.put(STORES.branches, updated);
  if (oldStatus !== updated.status) {
    await logActivity(
      branch.ticketId,
      'Branch Sync Updated',
      `${branch.branchName} status changed to ${updated.status}`,
      developer,
      oldStatus,
      updated.status,
    );
  }
  await touchTicket(branch.ticketId);
}

export async function saveDeployment(
  deployment: Deployment,
  oldStatus: string,
  developer: string,
): Promise<void> {
  await repository.put(STORES.deployments, deployment);
  if (oldStatus !== deployment.deploymentStatus) {
    await logActivity(
      deployment.ticketId,
      'Deployment Updated',
      `${deployment.environment} deployment status: ${deployment.deploymentStatus}`,
      developer,
      oldStatus,
      deployment.deploymentStatus,
    );
  }
  await touchTicket(deployment.ticketId);
}

export async function saveFollowUp(
  action: FollowUpAction,
  developer: string,
  isNew: boolean,
): Promise<void> {
  const updated: FollowUpAction = {
    ...action,
    completedAt: action.status === 'Completed' ? action.completedAt ?? nowISO() : null,
  };
  await repository.put(STORES.followUps, updated);
  await logActivity(
    action.ticketId,
    isNew ? 'Follow-up Created' : 'Follow-up Updated',
    `${action.actionDescription} — ${updated.status}`,
    developer,
  );
  await touchTicket(action.ticketId);
}

export async function deleteFollowUp(action: FollowUpAction, developer: string): Promise<void> {
  await repository.delete(STORES.followUps, action.id);
  await logActivity(action.ticketId, 'Follow-up Deleted', action.actionDescription, developer);
}

export async function touchTicket(ticketId: string): Promise<void> {
  const t = await repository.get<Ticket>(STORES.tickets, ticketId);
  if (t) {
    await repository.put(STORES.tickets, { ...t, updatedAt: nowISO() });
  }
}

export async function saveSettings(settings: Settings): Promise<void> {
  await repository.put(STORES.settings, settings);
}

export async function importData(data: Partial<AppData>): Promise<void> {
  await repository.clearAll();
  if (data.tickets) await repository.putMany(STORES.tickets, data.tickets);
  if (data.prs) await repository.putMany(STORES.prs, data.prs);
  if (data.branches) await repository.putMany(STORES.branches, data.branches);
  if (data.deployments) await repository.putMany(STORES.deployments, data.deployments);
  if (data.activities) await repository.putMany(STORES.activities, data.activities);
  if (data.followUps) await repository.putMany(STORES.followUps, data.followUps);
  await repository.put(STORES.settings, data.settings ?? DEFAULT_SETTINGS);
}
