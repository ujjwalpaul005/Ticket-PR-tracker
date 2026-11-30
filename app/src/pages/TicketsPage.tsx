import { useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Box,
  Button,
  Card,
  IconButton,
  MenuItem,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Tooltip,
  Typography,
  InputAdornment,
} from '@mui/material';
import { Search, Plus, Eye, Pencil, Trash2 } from 'lucide-react';
import { useApp } from '../state/AppContext';
import { sortTickets, ticketMatchesSearch } from '../logic/sync';
import {
  AgingStatusChip,
  ChangeTypeChip,
  OverallStatusChip,
  PRStatusChip,
} from '../components/StatusChips';
import { formatDate } from '../utils/helpers';
import type { BranchName, TicketView } from '../types/models';
import { ALL_BRANCHES } from '../types/models';
import { TicketFormDialog } from '../components/TicketFormDialog';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { deleteTicket } from '../storage/dataService';

function branchPRStatus(view: TicketView, branch: BranchName) {
  const prs = view.prs.filter((p) => p.targetBranch === branch);
  if (prs.length === 0) return <Typography variant="caption" color="text.disabled">—</Typography>;
  return (
    <Stack direction="row" spacing={0.5} flexWrap="wrap" useFlexGap>
      {prs.map((p) => (
        <PRStatusChip key={p.id} status={p.status} />
      ))}
    </Stack>
  );
}

export function TicketsPage() {
  const { views, refresh } = useApp();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [search, setSearch] = useState('');
  const [type, setType] = useState(params.get('type') ?? '');
  const [branch, setBranch] = useState('');
  const [sync, setSync] = useState(params.get('sync') ?? '');
  const [developer, setDeveloper] = useState('');
  const [aging, setAging] = useState('');
  const [sort, setSort] = useState('last-updated');
  const [formOpen, setFormOpen] = useState(false);
  const [toDelete, setToDelete] = useState<TicketView | null>(null);

  const developers = useMemo(() => Array.from(new Set(views.map((v) => v.ticket.developer))).sort(), [views]);

  const filtered = useMemo(() => {
    let list = views.filter((v) => ticketMatchesSearch(v, search));
    if (type) list = list.filter((v) => v.ticket.changeType === type);
    if (branch) list = list.filter((v) => v.pendingBranches.includes(branch as BranchName));
    if (sync) list = list.filter((v) => (sync === 'Fully Synced' ? v.isFullySynced : !v.isFullySynced));
    if (developer) list = list.filter((v) => v.ticket.developer === developer);
    if (aging) list = list.filter((v) => v.agingStatus === aging);
    return sortTickets(list, sort);
  }, [views, search, type, branch, sync, developer, aging, sort]);

  return (
    <Box>
      <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 2 }}>
        <Typography variant="h4">All Tickets</Typography>
        <Button variant="contained" startIcon={<Plus size={16} />} onClick={() => setFormOpen(true)}>
          Add Ticket
        </Button>
      </Stack>

      <Card variant="outlined" sx={{ mb: 2, p: 1.5 }}>
        <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
          <TextField
            size="small"
            placeholder="Search ticket, PR, developer…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            sx={{ minWidth: 240, flex: 1 }}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <Search size={16} />
                </InputAdornment>
              ),
            }}
          />
          <TextField select size="small" label="Type" value={type} onChange={(e) => setType(e.target.value)} sx={{ minWidth: 120 }}>
            <MenuItem value="">All</MenuItem>
            <MenuItem value="Standard">Standard</MenuItem>
            <MenuItem value="Hotfix">Hotfix</MenuItem>
          </TextField>
          <TextField select size="small" label="Pending Branch" value={branch} onChange={(e) => setBranch(e.target.value)} sx={{ minWidth: 150 }}>
            <MenuItem value="">Any</MenuItem>
            {ALL_BRANCHES.map((b) => (
              <MenuItem key={b} value={b}>{b}</MenuItem>
            ))}
          </TextField>
          <TextField select size="small" label="Sync" value={sync} onChange={(e) => setSync(e.target.value)} sx={{ minWidth: 130 }}>
            <MenuItem value="">All</MenuItem>
            <MenuItem value="Fully Synced">Fully Synced</MenuItem>
            <MenuItem value="Pending">Pending</MenuItem>
          </TextField>
          <TextField select size="small" label="Developer" value={developer} onChange={(e) => setDeveloper(e.target.value)} sx={{ minWidth: 140 }}>
            <MenuItem value="">All</MenuItem>
            {developers.map((d) => (
              <MenuItem key={d} value={d}>{d}</MenuItem>
            ))}
          </TextField>
          <TextField select size="small" label="Aging" value={aging} onChange={(e) => setAging(e.target.value)} sx={{ minWidth: 150 }}>
            <MenuItem value="">All</MenuItem>
            {['Recent', 'Attention Required', 'Overdue', 'Critical', 'Synced'].map((a) => (
              <MenuItem key={a} value={a}>{a}</MenuItem>
            ))}
          </TextField>
          <TextField select size="small" label="Sort" value={sort} onChange={(e) => setSort(e.target.value)} sx={{ minWidth: 170 }}>
            <MenuItem value="last-updated">Last Updated</MenuItem>
            <MenuItem value="newest">Newest Ticket</MenuItem>
            <MenuItem value="oldest-hotfix">Oldest Hotfix</MenuItem>
            <MenuItem value="follow-up">Follow-up Date</MenuItem>
            <MenuItem value="pending-count">Pending Sync Count</MenuItem>
          </TextField>
        </Stack>
      </Card>

      <TableContainer component={Card} variant="outlined">
        <Table size="small" stickyHeader>
          <TableHead>
            <TableRow>
              <TableCell>Ticket</TableCell>
              <TableCell>Description</TableCell>
              <TableCell>Type</TableCell>
              <TableCell>Developer</TableCell>
              <TableCell>Dev</TableCell>
              <TableCell>Test</TableCell>
              <TableCell>Regr</TableCell>
              <TableCell>Prod-HF</TableCell>
              <TableCell>Prod</TableCell>
              <TableCell>Sync</TableCell>
              <TableCell>Created</TableCell>
              <TableCell>Updated</TableCell>
              <TableCell>Follow-up</TableCell>
              <TableCell>Aging</TableCell>
              <TableCell align="right">Actions</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {filtered.map((v) => (
              <TableRow key={v.ticket.id} hover>
                <TableCell>
                  <Typography
                    component="span"
                    fontWeight={600}
                    sx={{ cursor: 'pointer', color: 'primary.main' }}
                    onClick={() => navigate(`/tickets/${v.ticket.id}`)}
                  >
                    {v.ticket.ticketId}
                  </Typography>
                </TableCell>
                <TableCell sx={{ maxWidth: 240 }}>
                  <Typography variant="body2" noWrap title={v.ticket.description}>
                    {v.ticket.description}
                  </Typography>
                </TableCell>
                <TableCell><ChangeTypeChip type={v.ticket.changeType} /></TableCell>
                <TableCell>{v.ticket.developer}</TableCell>
                <TableCell>{branchPRStatus(v, 'Development')}</TableCell>
                <TableCell>{branchPRStatus(v, 'Testing')}</TableCell>
                <TableCell>{branchPRStatus(v, 'Regression')}</TableCell>
                <TableCell>{branchPRStatus(v, 'Production-Hotfix')}</TableCell>
                <TableCell>
                  {v.productionDeployment ? (
                    <Typography variant="caption">{v.productionDeployment.deploymentStatus}</Typography>
                  ) : (
                    <Typography variant="caption" color="text.disabled">—</Typography>
                  )}
                </TableCell>
                <TableCell><OverallStatusChip status={v.isFullySynced ? 'Fully Synced' : v.isHotfix && v.productionDeployment?.deploymentStatus === 'Deployed' ? 'Pending Backport' : 'In Progress'} /></TableCell>
                <TableCell>{formatDate(v.ticket.createdAt)}</TableCell>
                <TableCell>{formatDate(v.ticket.updatedAt)}</TableCell>
                <TableCell>{formatDate(v.ticket.followUpDate)}</TableCell>
                <TableCell>{v.isHotfix ? <AgingStatusChip status={v.agingStatus} /> : '—'}</TableCell>
                <TableCell align="right">
                  <Tooltip title="View">
                    <IconButton size="small" onClick={() => navigate(`/tickets/${v.ticket.id}`)}>
                      <Eye size={15} />
                    </IconButton>
                  </Tooltip>
                  <Tooltip title="Edit">
                    <IconButton size="small" onClick={() => navigate(`/tickets/${v.ticket.id}?edit=1`)}>
                      <Pencil size={15} />
                    </IconButton>
                  </Tooltip>
                  <Tooltip title="Delete">
                    <IconButton size="small" color="error" onClick={() => setToDelete(v)}>
                      <Trash2 size={15} />
                    </IconButton>
                  </Tooltip>
                </TableCell>
              </TableRow>
            ))}
            {filtered.length === 0 && (
              <TableRow>
                <TableCell colSpan={15} align="center" sx={{ py: 4 }}>
                  <Typography color="text.secondary">No tickets match your filters.</Typography>
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </TableContainer>

      <TicketFormDialog open={formOpen} onClose={() => setFormOpen(false)} onSaved={refresh} />

      <ConfirmDialog
        open={!!toDelete}
        title="Delete ticket?"
        message={`This will permanently delete ${toDelete?.ticket.ticketId} and all its PRs, branches, deployments and history.`}
        confirmLabel="Delete"
        onCancel={() => setToDelete(null)}
        onConfirm={async () => {
          if (toDelete) await deleteTicket(toDelete.ticket.id);
          setToDelete(null);
          await refresh();
        }}
      />
    </Box>
  );
}
