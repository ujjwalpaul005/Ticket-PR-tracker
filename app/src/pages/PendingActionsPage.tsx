import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box,
  Button,
  Card,
  Chip,
  MenuItem,
  Stack,
  Tab,
  Tabs,
  TextField,
  Typography,
} from '@mui/material';
import { CheckCircle2, Circle } from 'lucide-react';
import { useApp } from '../state/AppContext';
import { isOutstandingHotfix } from '../logic/sync';
import { saveFollowUp } from '../storage/dataService';
import { formatDate, isPast, isToday } from '../utils/helpers';
import type { FollowUpAction } from '../types/models';

type Bucket = 'Overdue' | 'Due Today' | 'Upcoming' | 'Pending' | 'Completed';

function bucketOf(a: FollowUpAction): Bucket {
  if (a.status === 'Completed') return 'Completed';
  if (isPast(a.dueDate)) return 'Overdue';
  if (isToday(a.dueDate)) return 'Due Today';
  if (a.dueDate) return 'Upcoming';
  return 'Pending';
}

export function PendingActionsPage() {
  const { views, data, refresh } = useApp();
  const navigate = useNavigate();
  const [tab, setTab] = useState<Bucket>('Overdue');
  const [developer, setDeveloper] = useState('');

  const developers = useMemo(
    () => Array.from(new Set(data.followUps.map((f) => f.assignedTo))).sort(),
    [data.followUps],
  );

  const actions = useMemo(() => {
    let list = data.followUps;
    if (developer) list = list.filter((f) => f.assignedTo === developer);
    return list;
  }, [data.followUps, developer]);

  const grouped = useMemo(() => {
    const g: Record<Bucket, FollowUpAction[]> = {
      Overdue: [],
      'Due Today': [],
      Upcoming: [],
      Pending: [],
      Completed: [],
    };
    for (const a of actions) g[bucketOf(a)].push(a);
    (Object.keys(g) as Bucket[]).forEach((k) =>
      g[k].sort((x, y) => (x.dueDate ?? '').localeCompare(y.dueDate ?? '')),
    );
    return g;
  }, [actions]);

  const ticketOf = (id: string) => views.find((v) => v.ticket.id === id);

  const autoActions = useMemo(() => {
    const items: { key: string; text: string; ticketId: string; ticketLabel: string; severity: 'error' | 'warning' | 'info' }[] = [];
    for (const v of views) {
      if (!isOutstandingHotfix(v)) continue;
      for (const b of v.pendingBranches) {
        const hasOpen = v.prs.some((p) => p.targetBranch === b && (p.status === 'Open' || p.status === 'Draft'));
        const hasAny = v.prs.some((p) => p.targetBranch === b);
        if (!hasAny) {
          items.push({ key: `${v.ticket.id}-${b}-missing`, text: `Missing backport PR to ${b}`, ticketId: v.ticket.id, ticketLabel: v.ticket.ticketId, severity: 'error' });
        } else if (hasOpen) {
          items.push({ key: `${v.ticket.id}-${b}-open`, text: `Open backport PR to ${b} needs merge`, ticketId: v.ticket.id, ticketLabel: v.ticket.ticketId, severity: 'warning' });
        }
      }
      if (isPast(v.ticket.followUpDate)) {
        items.push({ key: `${v.ticket.id}-fu`, text: `Follow-up overdue (${formatDate(v.ticket.followUpDate)})`, ticketId: v.ticket.id, ticketLabel: v.ticket.ticketId, severity: 'error' });
      }
    }
    return items;
  }, [views]);

  const toggle = async (a: FollowUpAction) => {
    await saveFollowUp(
      { ...a, status: a.status === 'Completed' ? 'Pending' : 'Completed' },
      'local-user',
      false,
    );
    await refresh();
  };

  const current = grouped[tab];

  return (
    <Box>
      <Typography variant="h4" gutterBottom>
        Pending Actions
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
        Auto-detected synchronization gaps and tracked follow-up tasks.
      </Typography>

      <Card variant="outlined" sx={{ mb: 2 }}>
        <Box sx={{ p: 1.5, borderBottom: 1, borderColor: 'divider' }}>
          <Typography variant="subtitle2" gutterBottom>
            Auto-detected ({autoActions.length})
          </Typography>
          <Stack spacing={0.75}>
            {autoActions.length === 0 && <Typography variant="body2" color="text.secondary">Nothing outstanding.</Typography>}
            {autoActions.map((a) => (
              <Stack key={a.key} direction="row" spacing={1} alignItems="center">
                <Chip size="small" color={a.severity} label={a.severity === 'error' ? 'Action' : 'Review'} />
                <Typography
                  variant="body2"
                  sx={{ cursor: 'pointer', color: 'primary.main' }}
                  onClick={() => navigate(`/tickets/${a.ticketId}`)}
                >
                  {a.ticketLabel}: {a.text}
                </Typography>
              </Stack>
            ))}
          </Stack>
        </Box>
      </Card>

      <Stack direction="row" spacing={1} sx={{ mb: 1 }} alignItems="center">
        <TextField select size="small" label="Developer" value={developer} onChange={(e) => setDeveloper(e.target.value)} sx={{ minWidth: 160 }}>
          <MenuItem value="">All</MenuItem>
          {developers.map((d) => (
            <MenuItem key={d} value={d}>{d}</MenuItem>
          ))}
        </TextField>
      </Stack>

      <Tabs value={tab} onChange={(_, v) => setTab(v)} sx={{ mb: 1, minHeight: 36 }}>
        {(Object.keys(grouped) as Bucket[]).map((b) => (
          <Tab key={b} label={`${b} (${grouped[b].length})`} value={b} sx={{ minHeight: 36, py: 0 }} />
        ))}
      </Tabs>

      <Card variant="outlined">
        <Stack divider={<Box sx={{ borderBottom: 1, borderColor: 'divider' }} />}>
          {current.length === 0 && (
            <Box sx={{ p: 3, textAlign: 'center' }}>
              <Typography color="text.secondary">No actions in this bucket.</Typography>
            </Box>
          )}
          {current.map((a) => {
            const v = ticketOf(a.ticketId);
            return (
              <Stack key={a.id} direction="row" spacing={1.5} alignItems="center" sx={{ p: 1.5 }}>
                <Button
                  size="small"
                  onClick={() => toggle(a)}
                  sx={{ minWidth: 0, p: 0.5 }}
                  color={a.status === 'Completed' ? 'success' : 'inherit'}
                >
                  {a.status === 'Completed' ? <CheckCircle2 size={18} /> : <Circle size={18} />}
                </Button>
                <Box sx={{ flex: 1 }}>
                  <Typography variant="body2" sx={{ textDecoration: a.status === 'Completed' ? 'line-through' : 'none' }}>
                    {a.actionDescription}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    {v?.ticket.ticketId ?? '—'} · {a.branchName || 'General'} · {a.assignedTo} · Due {formatDate(a.dueDate)}
                  </Typography>
                </Box>
                {v && (
                  <Button size="small" onClick={() => navigate(`/tickets/${v.ticket.id}`)}>
                    Open
                  </Button>
                )}
              </Stack>
            );
          })}
        </Stack>
      </Card>
    </Box>
  );
}
