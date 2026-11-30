import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box,
  Card,
  CardContent,
  MenuItem,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography,
  Chip,
} from '@mui/material';
import { useApp } from '../state/AppContext';
import { isOutstandingHotfix } from '../logic/sync';
import { AgingStatusChip } from '../components/StatusChips';
import { ALL_BRANCHES } from '../types/models';
import { formatDate } from '../utils/helpers';

export function AgingMonitorPage() {
  const { views, settings } = useApp();
  const navigate = useNavigate();
  const [developer, setDeveloper] = useState('');
  const [aging, setAging] = useState('');
  const [branch, setBranch] = useState('');

  const developers = useMemo(
    () => Array.from(new Set(views.filter((v) => v.isHotfix).map((v) => v.ticket.developer))).sort(),
    [views],
  );

  const rows = useMemo(() => {
    let list = views.filter(isOutstandingHotfix);
    if (developer) list = list.filter((v) => v.ticket.developer === developer);
    if (aging) list = list.filter((v) => v.agingStatus === aging);
    if (branch) list = list.filter((v) => v.pendingBranches.includes(branch as never));
    return list.sort((a, b) => (b.daysPending ?? 0) - (a.daysPending ?? 0));
  }, [views, developer, aging, branch]);

  const oldest = rows[0];
  const t = settings.agingThresholds;

  return (
    <Box>
      <Typography variant="h4" gutterBottom>
        Hotfix Aging Monitor
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
        Age is measured from the Production deployment date until all required branches are synchronized.
        Thresholds: Recent ≤ {t.recentMaxDays}d · Attention ≤ {t.attentionMaxDays}d · Overdue ≤ {t.overdueMaxDays}d · Critical &gt; {t.overdueMaxDays}d.
      </Typography>

      {oldest && (
        <Card variant="outlined" sx={{ mb: 2, borderLeft: 4, borderLeftColor: 'error.main' }}>
          <CardContent>
            <Typography variant="caption" color="text.secondary">Oldest unresolved hotfix</Typography>
            <Stack direction="row" spacing={2} alignItems="center" flexWrap="wrap" useFlexGap>
              <Typography variant="h5" sx={{ cursor: 'pointer', color: 'primary.main' }} onClick={() => navigate(`/tickets/${oldest.ticket.id}`)}>
                {oldest.ticket.ticketId}
              </Typography>
              <Typography variant="body2">{oldest.ticket.description}</Typography>
              <Chip color="error" label={`${oldest.daysPending} days pending`} size="small" />
              <AgingStatusChip status={oldest.agingStatus} />
              <Typography variant="caption" color="text.secondary">
                Pending: {oldest.pendingBranches.join(', ')} · {oldest.pendingPRCount} unmerged PR(s)
              </Typography>
            </Stack>
          </CardContent>
        </Card>
      )}

      <Stack direction="row" spacing={1} sx={{ mb: 2 }} flexWrap="wrap" useFlexGap>
        <TextField select size="small" label="Developer" value={developer} onChange={(e) => setDeveloper(e.target.value)} sx={{ minWidth: 150 }}>
          <MenuItem value="">All</MenuItem>
          {developers.map((d) => (
            <MenuItem key={d} value={d}>{d}</MenuItem>
          ))}
        </TextField>
        <TextField select size="small" label="Aging Status" value={aging} onChange={(e) => setAging(e.target.value)} sx={{ minWidth: 170 }}>
          <MenuItem value="">All</MenuItem>
          {['Recent', 'Attention Required', 'Overdue', 'Critical'].map((a) => (
            <MenuItem key={a} value={a}>{a}</MenuItem>
          ))}
        </TextField>
        <TextField select size="small" label="Pending Branch" value={branch} onChange={(e) => setBranch(e.target.value)} sx={{ minWidth: 160 }}>
          <MenuItem value="">Any</MenuItem>
          {ALL_BRANCHES.map((b) => (
            <MenuItem key={b} value={b}>{b}</MenuItem>
          ))}
        </TextField>
      </Stack>

      <TableContainer component={Card} variant="outlined">
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>Ticket</TableCell>
              <TableCell>Description</TableCell>
              <TableCell>Prod Deployed</TableCell>
              <TableCell align="right">Days Pending</TableCell>
              <TableCell>Pending Branches</TableCell>
              <TableCell align="right">Unmerged PRs</TableCell>
              <TableCell>Developer</TableCell>
              <TableCell>Follow-up</TableCell>
              <TableCell>Aging</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {rows.map((v) => (
              <TableRow
                key={v.ticket.id}
                hover
                sx={v.agingStatus === 'Critical' ? { bgcolor: 'error.main', '& td': { color: 'error.contrastText' } } : undefined}
              >
                <TableCell>
                  <Typography component="span" fontWeight={600} sx={{ cursor: 'pointer' }} onClick={() => navigate(`/tickets/${v.ticket.id}`)}>
                    {v.ticket.ticketId}
                  </Typography>
                </TableCell>
                <TableCell sx={{ maxWidth: 260 }}><Typography variant="body2" noWrap>{v.ticket.description}</Typography></TableCell>
                <TableCell>{formatDate(v.productionDeployedAt)}</TableCell>
                <TableCell align="right"><strong>{v.daysPending}</strong></TableCell>
                <TableCell>{v.pendingBranches.join(', ')}</TableCell>
                <TableCell align="right">{v.pendingPRCount}</TableCell>
                <TableCell>{v.ticket.developer}</TableCell>
                <TableCell>{formatDate(v.ticket.followUpDate)}</TableCell>
                <TableCell><AgingStatusChip status={v.agingStatus} /></TableCell>
              </TableRow>
            ))}
            {rows.length === 0 && (
              <TableRow>
                <TableCell colSpan={9} align="center" sx={{ py: 4 }}>
                  <Typography color="text.secondary">No outstanding hotfixes. 🎉</Typography>
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </TableContainer>
    </Box>
  );
}
