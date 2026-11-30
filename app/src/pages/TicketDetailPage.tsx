import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Divider,
  IconButton,
  MenuItem,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material';
import { ArrowLeft, ExternalLink, Plus, Pencil, Trash2, Check } from 'lucide-react';
import { useApp } from '../state/AppContext';
import { buildTicketView, isBranchSynchronized } from '../logic/sync';
import {
  AgingStatusChip,
  ChangeTypeChip,
  DeploymentStatusChip,
  PRStatusChip,
  SyncStatusChip,
} from '../components/StatusChips';
import { BranchFlow, BranchLegend } from '../components/BranchFlow';
import { HOTFIX_BRANCHES, STANDARD_BRANCHES, SYNC_STATUSES } from '../types/models';
import type { BranchSynchronization, Deployment, PullRequest, SyncStatus } from '../types/models';
import { formatDate, formatDateTime, fromDateInput, toDateInput } from '../utils/helpers';
import { PRFormDialog } from '../components/PRFormDialog';
import { TicketFormDialog } from '../components/TicketFormDialog';
import { ConfirmDialog } from '../components/ConfirmDialog';
import {
  deletePR,
  deleteTicket,
  saveBranch,
  saveDeployment,
  saveFollowUp,
} from '../storage/dataService';

export function TicketDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { views, settings, refresh } = useApp();
  const [editOpen, setEditOpen] = useState(false);
  const [prDialog, setPrDialog] = useState<{ pr?: PullRequest; branch?: string } | null>(null);
  const [deletePRTarget, setDeletePRTarget] = useState<PullRequest | null>(null);
  const [deleteTicketOpen, setDeleteTicketOpen] = useState(false);

  const view = useMemo(() => {
    const t = views.find((v) => v.ticket.id === id);
    return t ? buildTicketView(t, settings.agingThresholds) : undefined;
  }, [views, id, settings.agingThresholds]);

  useEffect(() => {
    if (params.get('edit') === '1') setEditOpen(true);
  }, [params]);

  if (!view) {
    return (
      <Box>
        <Button startIcon={<ArrowLeft size={16} />} onClick={() => navigate('/tickets')}>
          Back
        </Button>
        <Typography sx={{ mt: 2 }}>Ticket not found.</Typography>
      </Box>
    );
  }

  const order = view.isHotfix ? HOTFIX_BRANCHES : STANDARD_BRANCHES;
  const prsByBranch = (branch: string) => view.prs.filter((p) => p.targetBranch === branch);

  const updateBranch = async (branch: BranchSynchronization, patch: Partial<BranchSynchronization>) => {
    await saveBranch({ ...branch, ...patch }, branch.status, 'local-user');
    await refresh();
  };

  const updateDeployment = async (dep: Deployment, patch: Partial<Deployment>) => {
    await saveDeployment({ ...dep, ...patch }, dep.deploymentStatus, 'local-user');
    await refresh();
  };

  return (
    <Box>
      <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 2 }}>
        <IconButton onClick={() => navigate('/tickets')}>
          <ArrowLeft size={18} />
        </IconButton>
        <Typography variant="h4">{view.ticket.ticketId}</Typography>
        <ChangeTypeChip type={view.ticket.changeType} />
        {view.ticket.isDemo && <Chip size="small" label="Demo" variant="outlined" />}
        <Box sx={{ flex: 1 }} />
        <Button startIcon={<Pencil size={15} />} onClick={() => setEditOpen(true)}>
          Edit
        </Button>
        <Button color="error" startIcon={<Trash2 size={15} />} onClick={() => setDeleteTicketOpen(true)}>
          Delete
        </Button>
      </Stack>

      {view.isHotfix && view.productionDeployment?.deploymentStatus === 'Deployed' && !view.isFullySynced && (
        <Alert severity="warning" sx={{ mb: 2 }}>
          Production hotfix is deployed, but changes are still pending in{' '}
          <strong>{view.pendingBranches.join(', ')}</strong>.
        </Alert>
      )}

      <Stack direction={{ xs: 'column', md: 'row' }} spacing={2} sx={{ mb: 2 }}>
        <Card variant="outlined" sx={{ flex: 1 }}>
          <CardContent>
            <Typography variant="h6" gutterBottom>
              Ticket Information
            </Typography>
            <Stack spacing={0.75}>
              <Row label="Jira">
                <a href={view.ticket.jiraUrl} target="_blank" rel="noreferrer" style={{ color: 'inherit' }}>
                  {view.ticket.ticketId} <ExternalLink size={12} />
                </a>
              </Row>
              <Row label="Description">{view.ticket.description}</Row>
              <Row label="Developer">{view.ticket.developer}</Row>
              <Row label="Created">{formatDate(view.ticket.createdAt)}</Row>
              <Row label="Updated">{formatDateTime(view.ticket.updatedAt)}</Row>
              <Row label="Follow-up">{formatDate(view.ticket.followUpDate)}</Row>
              <Row label="Sync Status">
                {view.isFullySynced ? <Chip size="small" color="success" label="Fully Synced" /> : <Chip size="small" color="warning" label={view.isHotfix && view.productionDeployment?.deploymentStatus === 'Deployed' ? 'Pending Backport' : 'In Progress'} />}
              </Row>
              {view.isHotfix && (
                <Row label="Aging">
                  <Stack direction="row" spacing={1} alignItems="center">
                    <Typography variant="body2">{view.daysPending ?? '—'} days</Typography>
                    <AgingStatusChip status={view.agingStatus} />
                  </Stack>
                </Row>
              )}
              {view.ticket.notes && <Row label="Notes">{view.ticket.notes}</Row>}
            </Stack>
          </CardContent>
        </Card>

        <Card variant="outlined" sx={{ flex: 1 }}>
          <CardContent>
            <Typography variant="h6" gutterBottom>
              Branch Synchronization
            </Typography>
            <Box sx={{ mb: 1.5 }}>
              <BranchFlow branches={view.branches} prs={view.prs} order={order} />
            </Box>
            <BranchLegend />
            <Divider sx={{ my: 1.5 }} />
            <Stack spacing={1}>
              {view.branches
                .slice()
                .sort((a, b) => order.indexOf(a.branchName) - order.indexOf(b.branchName))
                .map((b) => (
                  <Stack key={b.id} direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap>
                    <Typography variant="body2" sx={{ width: 130, fontWeight: 600 }}>
                      {b.branchName}
                    </Typography>
                    <TextField
                      select
                      size="small"
                      value={b.status}
                      onChange={(e) => updateBranch(b, { status: e.target.value as SyncStatus })}
                      sx={{ width: 150 }}
                    >
                      {SYNC_STATUSES.map((s) => (
                        <MenuItem key={s} value={s}>{s}</MenuItem>
                      ))}
                    </TextField>
                    <TextField
                      select
                      size="small"
                      value={b.isRequired ? 'required' : 'not-required'}
                      onChange={(e) => updateBranch(b, { isRequired: e.target.value === 'required' })}
                      sx={{ width: 140 }}
                    >
                      <MenuItem value="required">Required</MenuItem>
                      <MenuItem value="not-required">Not Required</MenuItem>
                    </TextField>
                    {!b.isRequired && (
                      <TextField
                        size="small"
                        placeholder="Reason (optional)"
                        value={b.notRequiredReason}
                        onChange={(e) => updateBranch(b, { notRequiredReason: e.target.value })}
                        sx={{ flex: 1, minWidth: 140 }}
                      />
                    )}
                    {isBranchSynchronized(b, view.prs) && b.isRequired && (
                      <Tooltip title="Synchronized">
                        <Box sx={{ color: 'success.main', display: 'flex' }}>
                          <Check size={16} />
                        </Box>
                      </Tooltip>
                    )}
                  </Stack>
                ))}
            </Stack>
          </CardContent>
        </Card>
      </Stack>

      <Card variant="outlined" sx={{ mb: 2 }}>
        <CardContent>
          <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1 }}>
            <Typography variant="h6">Pull Requests ({view.prs.length})</Typography>
            <Button size="small" startIcon={<Plus size={15} />} onClick={() => setPrDialog({})}>
              Add PR
            </Button>
          </Stack>
          {order.map((branch) => {
            const prs = prsByBranch(branch);
            return (
              <Box key={branch} sx={{ mb: 1.5 }}>
                <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 0.5 }}>
                  <Typography variant="subtitle2">{branch}</Typography>
                  <Button size="small" startIcon={<Plus size={13} />} onClick={() => setPrDialog({ branch })}>
                    Add
                  </Button>
                </Stack>
                {prs.length === 0 ? (
                  <Typography variant="caption" color="text.disabled">
                    No PRs
                  </Typography>
                ) : (
                  <Table size="small">
                    <TableHead>
                      <TableRow>
                        <TableCell>PR</TableCell>
                        <TableCell>Title</TableCell>
                        <TableCell>Source</TableCell>
                        <TableCell>Status</TableCell>
                        <TableCell>Created</TableCell>
                        <TableCell>Merged</TableCell>
                        <TableCell align="right">Actions</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {prs.map((p) => (
                        <TableRow key={p.id} hover>
                          <TableCell>
                            <a href={p.prUrl} target="_blank" rel="noreferrer" style={{ color: 'inherit' }}>
                              #{p.prNumber} <ExternalLink size={11} />
                            </a>
                          </TableCell>
                          <TableCell>{p.prTitle}</TableCell>
                          <TableCell>{p.sourceBranch}</TableCell>
                          <TableCell><PRStatusChip status={p.status} /></TableCell>
                          <TableCell>{formatDate(p.createdAt)}</TableCell>
                          <TableCell>{formatDate(p.mergedAt)}</TableCell>
                          <TableCell align="right">
                            <IconButton size="small" onClick={() => setPrDialog({ pr: p })}>
                              <Pencil size={14} />
                            </IconButton>
                            <IconButton size="small" color="error" onClick={() => setDeletePRTarget(p)}>
                              <Trash2 size={14} />
                            </IconButton>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </Box>
            );
          })}
        </CardContent>
      </Card>

      <Stack direction={{ xs: 'column', md: 'row' }} spacing={2}>
        <Card variant="outlined" sx={{ flex: 1 }}>
          <CardContent>
            <Typography variant="h6" gutterBottom>
              Deployments
            </Typography>
            {view.deployments.length === 0 && <Typography variant="body2" color="text.secondary">No deployments recorded.</Typography>}
            <Stack spacing={1.5}>
              {view.deployments.map((d) => (
                <Stack key={d.id} direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap>
                  <Typography variant="body2" sx={{ width: 90, fontWeight: 600 }}>{d.environment}</Typography>
                  <TextField
                    select
                    size="small"
                    value={d.deploymentStatus}
                    onChange={(e) => updateDeployment(d, { deploymentStatus: e.target.value as Deployment['deploymentStatus'] })}
                    sx={{ width: 140 }}
                  >
                    {['Pending', 'Deployed', 'Failed', 'Rolled Back'].map((s) => (
                      <MenuItem key={s} value={s}>{s}</MenuItem>
                    ))}
                  </TextField>
                  <TextField
                    type="date"
                    size="small"
                    label="Date"
                    value={toDateInput(d.deploymentDate)}
                    onChange={(e) => updateDeployment(d, { deploymentDate: fromDateInput(e.target.value) })}
                    InputLabelProps={{ shrink: true }}
                    sx={{ width: 160 }}
                  />
                  <TextField
                    size="small"
                    label="Version"
                    value={d.releaseVersion}
                    onChange={(e) => updateDeployment(d, { releaseVersion: e.target.value })}
                    sx={{ width: 150 }}
                  />
                  <DeploymentStatusChip status={d.deploymentStatus} />
                </Stack>
              ))}
            </Stack>
          </CardContent>
        </Card>

        <Card variant="outlined" sx={{ flex: 1 }}>
          <CardContent>
            <Typography variant="h6" gutterBottom>
              Follow-up Actions
            </Typography>
            <Stack spacing={1}>
              {view.followUps.length === 0 && <Typography variant="body2" color="text.secondary">No follow-ups.</Typography>}
              {view.followUps.map((f) => (
                <Stack key={f.id} direction="row" spacing={1} alignItems="center">
                  <Typography variant="body2" sx={{ flex: 1, textDecoration: f.status === 'Completed' ? 'line-through' : 'none' }}>
                    {f.actionDescription}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">Due {formatDate(f.dueDate)}</Typography>
                  <Button
                    size="small"
                    onClick={async () => {
                      await saveFollowUp({ ...f, status: f.status === 'Completed' ? 'Pending' : 'Completed' }, 'local-user', false);
                      await refresh();
                    }}
                  >
                    {f.status === 'Completed' ? 'Reopen' : 'Complete'}
                  </Button>
                </Stack>
              ))}
              <Button
                size="small"
                startIcon={<Plus size={14} />}
                onClick={async () => {
                  await saveFollowUp(
                    {
                      id: `fu_${Date.now()}`,
                      ticketId: view.ticket.id,
                      branchName: view.pendingBranches[0] ?? '',
                      actionDescription: `Synchronize ${view.pendingBranches[0] ?? 'branches'}`,
                      assignedTo: view.ticket.developer,
                      dueDate: view.ticket.followUpDate,
                      status: 'Pending',
                      completedAt: null,
                    },
                    'local-user',
                    true,
                  );
                  await refresh();
                }}
              >
                Add Follow-up
              </Button>
            </Stack>
          </CardContent>
        </Card>
      </Stack>

      <Card variant="outlined" sx={{ mt: 2 }}>
        <CardContent>
          <Typography variant="h6" gutterBottom>
            Activity Timeline
          </Typography>
          <Stack spacing={1}>
            {view.activities.map((a) => (
              <Stack key={a.id} direction="row" spacing={1.5} alignItems="flex-start">
                <Box sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: 'primary.main', mt: 0.75 }} />
                <Box>
                  <Typography variant="body2">{a.description}</Typography>
                  <Typography variant="caption" color="text.secondary">
                    {formatDateTime(a.timestamp)} · {a.developer}
                  </Typography>
                </Box>
              </Stack>
            ))}
            {view.activities.length === 0 && <Typography variant="body2" color="text.secondary">No activity yet.</Typography>}
          </Stack>
        </CardContent>
      </Card>

      <TicketFormDialog open={editOpen} onClose={() => setEditOpen(false)} onSaved={refresh} ticket={view.ticket} />
      {prDialog && (
        <PRFormDialog
          open
          ticketId={view.ticket.id}
          pr={prDialog.pr}
          defaultBranch={prDialog.branch}
          onClose={() => setPrDialog(null)}
          onSaved={refresh}
        />
      )}
      <ConfirmDialog
        open={!!deletePRTarget}
        title="Delete PR?"
        message={`PR #${deletePRTarget?.prNumber} will be removed.`}
        confirmLabel="Delete"
        onCancel={() => setDeletePRTarget(null)}
        onConfirm={async () => {
          if (deletePRTarget) await deletePR(deletePRTarget, 'local-user');
          setDeletePRTarget(null);
          await refresh();
        }}
      />
      <ConfirmDialog
        open={deleteTicketOpen}
        title="Delete ticket?"
        message="This permanently deletes the ticket and all related records."
        confirmLabel="Delete"
        onCancel={() => setDeleteTicketOpen(false)}
        onConfirm={async () => {
          await deleteTicket(view.ticket.id);
          navigate('/tickets');
        }}
      />
    </Box>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <Stack direction="row" spacing={1}>
      <Typography variant="body2" color="text.secondary" sx={{ width: 100, flexShrink: 0 }}>
        {label}
      </Typography>
      <Box sx={{ flex: 1 }}>
        <Typography variant="body2" component="div">
          {children}
        </Typography>
      </Box>
    </Stack>
  );
}
