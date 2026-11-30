import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Divider,
  MenuItem,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { Plus, ExternalLink } from 'lucide-react';
import { useApp } from '../state/AppContext';
import { isOutstandingHotfix } from '../logic/sync';
import { AgingStatusChip, PRStatusChip, SyncStatusChip } from '../components/StatusChips';
import { BranchFlow } from '../components/BranchFlow';
import { HOTFIX_BRANCHES } from '../types/models';
import { formatDate } from '../utils/helpers';
import { PRFormDialog } from '../components/PRFormDialog';

export function HotfixTrackerPage() {
  const { views, refresh } = useApp();
  const navigate = useNavigate();
  const [developer, setDeveloper] = useState('');
  const [aging, setAging] = useState('');
  const [showSynced, setShowSynced] = useState(false);
  const [prDialog, setPrDialog] = useState<{ ticketId: string; branch?: string } | null>(null);

  const developers = useMemo(
    () => Array.from(new Set(views.filter((v) => v.isHotfix).map((v) => v.ticket.developer))).sort(),
    [views],
  );

  const hotfixes = useMemo(() => {
    let list = views.filter((v) => v.isHotfix);
    if (!showSynced) list = list.filter((v) => !v.isFullySynced);
    if (developer) list = list.filter((v) => v.ticket.developer === developer);
    if (aging) list = list.filter((v) => v.agingStatus === aging);
    return list.sort((a, b) => (b.daysPending ?? -1) - (a.daysPending ?? -1));
  }, [views, developer, aging, showSynced]);

  const outstanding = views.filter(isOutstandingHotfix);

  return (
    <Box>
      <Typography variant="h4" gutterBottom>
        Hotfix Tracker
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
        Every production hotfix stays here until all required branches are synchronized or marked Not Required.
      </Typography>

      {outstanding.length > 0 && (
        <Alert severity="warning" sx={{ mb: 2 }}>
          Production hotfix is deployed, but changes are still pending in{' '}
          <strong>
            {Array.from(new Set(outstanding.flatMap((v) => v.pendingBranches))).join(', ')}
          </strong>
          .
        </Alert>
      )}

      <Stack direction="row" spacing={1} sx={{ mb: 2 }} flexWrap="wrap" useFlexGap>
        <TextField select size="small" label="Developer" value={developer} onChange={(e) => setDeveloper(e.target.value)} sx={{ minWidth: 150 }}>
          <MenuItem value="">All</MenuItem>
          {developers.map((d) => (
            <MenuItem key={d} value={d}>{d}</MenuItem>
          ))}
        </TextField>
        <TextField select size="small" label="Aging" value={aging} onChange={(e) => setAging(e.target.value)} sx={{ minWidth: 160 }}>
          <MenuItem value="">All</MenuItem>
          {['Recent', 'Attention Required', 'Overdue', 'Critical', 'Synced'].map((a) => (
            <MenuItem key={a} value={a}>{a}</MenuItem>
          ))}
        </TextField>
        <TextField select size="small" label="Show" value={showSynced ? 'all' : 'open'} onChange={(e) => setShowSynced(e.target.value === 'all')} sx={{ minWidth: 150 }}>
          <MenuItem value="open">Outstanding only</MenuItem>
          <MenuItem value="all">All hotfixes</MenuItem>
        </TextField>
      </Stack>

      <Stack spacing={1.5}>
        {hotfixes.length === 0 && (
          <Card variant="outlined">
            <CardContent>
              <Typography color="text.secondary">No hotfixes match the current filters.</Typography>
            </CardContent>
          </Card>
        )}
        {hotfixes.map((v) => (
          <Card key={v.ticket.id} variant="outlined" sx={{ borderLeft: 4, borderLeftColor: v.isFullySynced ? 'success.main' : v.agingStatus === 'Critical' ? 'error.main' : 'warning.main' }}>
            <CardContent>
              <Stack direction="row" justifyContent="space-between" alignItems="flex-start" flexWrap="wrap" useFlexGap>
                <Box>
                  <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap>
                    <Typography
                      fontWeight={700}
                      sx={{ cursor: 'pointer', color: 'primary.main' }}
                      onClick={() => navigate(`/tickets/${v.ticket.id}`)}
                    >
                      {v.ticket.ticketId}
                    </Typography>
                    <Typography variant="body2">{v.ticket.description}</Typography>
                  </Stack>
                  <Typography variant="caption" color="text.secondary">
                    {v.ticket.developer} · Deployed {formatDate(v.productionDeployedAt)} · Follow-up {formatDate(v.ticket.followUpDate)}
                  </Typography>
                </Box>
                <Stack direction="row" spacing={1} alignItems="center">
                  {v.isFullySynced ? (
                    <Chip size="small" color="success" label="Fully Synced" />
                  ) : (
                    <>
                      <Typography variant="caption" fontWeight={700}>{v.daysPending}d pending</Typography>
                      <AgingStatusChip status={v.agingStatus} />
                    </>
                  )}
                </Stack>
              </Stack>

              <Box sx={{ my: 1.5 }}>
                <BranchFlow branches={v.branches} prs={v.prs} order={HOTFIX_BRANCHES} />
              </Box>

              <Divider sx={{ mb: 1 }} />
              <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap alignItems="center">
                {v.branches
                  .filter((b) => b.isRequired)
                  .map((b) => (
                    <Stack key={b.id} direction="row" spacing={0.5} alignItems="center">
                      <Typography variant="caption" color="text.secondary">{b.branchName}:</Typography>
                      <SyncStatusChip status={b.status} />
                    </Stack>
                  ))}
              </Stack>

              <Stack direction="row" spacing={1} sx={{ mt: 1.5 }} flexWrap="wrap" useFlexGap alignItems="center">
                {v.prs.map((p) => (
                  <Chip
                    key={p.id}
                    size="small"
                    variant="outlined"
                    label={`#${p.prNumber} → ${p.targetBranch}`}
                    icon={<ExternalLink size={12} />}
                    component="a"
                    href={p.prUrl}
                    target="_blank"
                    clickable
                  />
                ))}
                <Button size="small" startIcon={<Plus size={14} />} onClick={() => setPrDialog({ ticketId: v.ticket.id })}>
                  Add Backport PR
                </Button>
                <Button size="small" onClick={() => navigate(`/tickets/${v.ticket.id}`)}>
                  Manage
                </Button>
              </Stack>
            </CardContent>
          </Card>
        ))}
      </Stack>

      {prDialog && (
        <PRFormDialog
          open
          ticketId={prDialog.ticketId}
          defaultBranch={prDialog.branch}
          onClose={() => setPrDialog(null)}
          onSaved={refresh}
        />
      )}
    </Box>
  );
}
