import type {
  AgingStatus,
  AgingThresholds,
  BranchName,
  BranchSynchronization,
  Deployment,
  OverallStatus,
  PullRequest,
  Ticket,
  TicketBundle,
  TicketView,
} from '../types/models';
import { daysBetween } from '../utils/helpers';

/**
 * A branch is synchronized only when every PR targeting it is Merged.
 * A PR URL alone never counts. A closed-but-unmerged PR does not count.
 */
export function isBranchSynchronized(
  branch: BranchSynchronization,
  prs: PullRequest[],
): boolean {
  if (!branch.isRequired) return true;
  if (branch.status === 'Completed') return true;
  const branchPRs = prs.filter((p) => p.targetBranch === branch.branchName);
  if (branchPRs.length === 0) return false;
  return branchPRs.every((p) => p.status === 'Merged');
}

export function pendingBranchesFor(bundle: TicketBundle): BranchName[] {
  return bundle.branches
    .filter((b) => b.isRequired && !isBranchSynchronized(b, bundle.prs))
    .map((b) => b.branchName);
}

export function completedBranchesFor(bundle: TicketBundle): BranchName[] {
  return bundle.branches
    .filter((b) => b.isRequired && isBranchSynchronized(b, bundle.prs))
    .map((b) => b.branchName);
}

export function notRequiredBranchesFor(bundle: TicketBundle): BranchName[] {
  return bundle.branches.filter((b) => !b.isRequired).map((b) => b.branchName);
}

export function pendingPRCountFor(bundle: TicketBundle): number {
  const pending = new Set(pendingBranchesFor(bundle));
  return bundle.prs.filter((p) => pending.has(p.targetBranch) && p.status !== 'Merged').length;
}

export function openPRCountFor(bundle: TicketBundle): number {
  return bundle.prs.filter((p) => p.status === 'Open' || p.status === 'Draft').length;
}

export function productionDeploymentFor(bundle: TicketBundle): Deployment | undefined {
  return bundle.deployments.find((d) => d.environment === 'Production');
}

export function isFullySynced(bundle: TicketBundle): boolean {
  return pendingBranchesFor(bundle).length === 0;
}

export function computeOverallStatus(bundle: TicketBundle): OverallStatus {
  const pending = pendingBranchesFor(bundle);
  if (pending.length === 0) return 'Fully Synced';
  const prod = productionDeploymentFor(bundle);
  const prodDeployed = prod?.deploymentStatus === 'Deployed';
  if (bundle.ticket.changeType === 'Hotfix' && prodDeployed) return 'Pending Backport';
  if (bundle.prs.length === 0) return 'Not Started';
  return 'In Progress';
}

export function agingStatusFor(
  days: number | null,
  synced: boolean,
  thresholds: AgingThresholds,
): AgingStatus {
  if (synced) return 'Synced';
  if (days == null) return 'Recent';
  if (days <= thresholds.recentMaxDays) return 'Recent';
  if (days <= thresholds.attentionMaxDays) return 'Attention Required';
  if (days <= thresholds.overdueMaxDays) return 'Overdue';
  return 'Critical';
}

export function buildTicketView(
  bundle: TicketBundle,
  thresholds: AgingThresholds,
): TicketView {
  const pendingBranches = pendingBranchesFor(bundle);
  const completedBranches = completedBranchesFor(bundle);
  const notRequiredBranches = notRequiredBranchesFor(bundle);
  const productionDeployment = productionDeploymentFor(bundle);
  const synced = pendingBranches.length === 0;
  const productionDeployedAt =
    productionDeployment?.deploymentStatus === 'Deployed'
      ? productionDeployment.deploymentDate
      : null;
  const daysPending = productionDeployedAt ? daysBetween(productionDeployedAt) : null;
  return {
    ...bundle,
    pendingBranches,
    completedBranches,
    notRequiredBranches,
    pendingPRCount: pendingPRCountFor(bundle),
    openPRCount: openPRCountFor(bundle),
    productionDeployment,
    productionDeployedAt,
    daysPending,
    agingStatus: agingStatusFor(daysPending, synced, thresholds),
    isFullySynced: synced,
    isHotfix: bundle.ticket.changeType === 'Hotfix',
  };
}

/** Hotfixes that are deployed to production but not fully synchronized. */
export function isOutstandingHotfix(view: TicketView): boolean {
  return (
    view.isHotfix &&
    view.productionDeployment?.deploymentStatus === 'Deployed' &&
    !view.isFullySynced
  );
}

export function syncStatusLabel(view: TicketView): string {
  if (view.isFullySynced) return 'Fully Synced';
  if (view.isHotfix && view.productionDeployment?.deploymentStatus === 'Deployed')
    return 'Pending Backport';
  if (view.pendingBranches.length > 0) return 'In Progress';
  return 'Not Started';
}

export function ticketMatchesSearch(view: TicketView, query: string): boolean {
  if (!query.trim()) return true;
  const q = query.toLowerCase();
  const t = view.ticket;
  if (t.ticketId.toLowerCase().includes(q)) return true;
  if (t.description.toLowerCase().includes(q)) return true;
  if (t.developer.toLowerCase().includes(q)) return true;
  if (t.notes.toLowerCase().includes(q)) return true;
  return view.prs.some(
    (p) =>
      p.prNumber.toLowerCase().includes(q) ||
      p.prTitle.toLowerCase().includes(q) ||
      p.prUrl.toLowerCase().includes(q),
  );
}

export function sortTickets(
  views: TicketView[],
  sort: string,
): TicketView[] {
  const copy = [...views];
  switch (sort) {
    case 'oldest-hotfix':
      return copy.sort((a, b) => {
        const aHot = a.isHotfix && !a.isFullySynced ? 1 : 0;
        const bHot = b.isHotfix && !b.isFullySynced ? 1 : 0;
        if (aHot !== bHot) return bHot - aHot;
        return (b.daysPending ?? -1) - (a.daysPending ?? -1);
      });
    case 'newest':
      return copy.sort(
        (a, b) => new Date(b.ticket.createdAt).getTime() - new Date(a.ticket.createdAt).getTime(),
      );
    case 'last-updated':
      return copy.sort(
        (a, b) => new Date(b.ticket.updatedAt).getTime() - new Date(a.ticket.updatedAt).getTime(),
      );
    case 'follow-up':
      return copy.sort((a, b) => {
        const av = a.ticket.followUpDate ? new Date(a.ticket.followUpDate).getTime() : Infinity;
        const bv = b.ticket.followUpDate ? new Date(b.ticket.followUpDate).getTime() : Infinity;
        return av - bv;
      });
    case 'pending-count':
      return copy.sort((a, b) => b.pendingBranches.length - a.pendingBranches.length);
    default:
      return copy;
  }
}

export function ticketToView(ticket: Ticket, bundle: TicketBundle, thresholds: AgingThresholds) {
  return buildTicketView(bundle, thresholds);
}
