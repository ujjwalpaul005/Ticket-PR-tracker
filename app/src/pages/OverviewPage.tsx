import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Alert,
  Box,
  Card,
  CardActionArea,
  CardContent,
  Grid,
  Stack,
  Typography,
} from '@mui/material';
import {
  Ticket as TicketIcon,
  GitPullRequest,
  GitMerge,
  Flame,
  ArrowLeftRight,
  CheckCircle2,
  Timer,
  ListChecks,
} from 'lucide-react';
import { useApp } from '../state/AppContext';
import { isOutstandingHotfix } from '../logic/sync';
import { AgingStatusChip, ChangeTypeChip } from '../components/StatusChips';
import { formatDate } from '../utils/helpers';

interface CardDef {
  key: string;
  label: string;
  value: number;
  icon: React.ReactNode;
  color: string;
  to: string;
}

export function OverviewPage() {
  const { views } = useApp();
  const navigate = useNavigate();

  const stats = useMemo(() => {
    const totalTickets = views.length;
    const totalPRs = views.reduce((s, v) => s + v.prs.length, 0);
    const standard = views.filter((v) => !v.isHotfix).length;
    const hotfixes = views.filter((v) => v.isHotfix).length;
    const pendingBackports = views.filter(
      (v) => v.isHotfix && v.productionDeployment?.deploymentStatus === 'Deployed' && !v.isFullySynced,
    ).length;
    const fullySynced = views.filter((v) => v.isFullySynced).length;
    const overdueHotfixes = views.filter(
      (v) => isOutstandingHotfix(v) && (v.agingStatus === 'Overdue' || v.agingStatus === 'Critical'),
    ).length;
    const pendingActions = views.filter((v) => !v.isFullySynced).length;
    return { totalTickets, totalPRs, standard, hotfixes, pendingBackports, fullySynced, overdueHotfixes, pendingActions };
  }, [views]);

  const cards: CardDef[] = [
    { key: 'tickets', label: 'Total Tickets', value: stats.totalTickets, icon: <TicketIcon size={18} />, color: '#2563eb', to: '/tickets' },
    { key: 'prs', label: 'Total PRs', value: stats.totalPRs, icon: <GitPullRequest size={18} />, color: '#8b5cf6', to: '/tickets' },
    { key: 'standard', label: 'Standard Changes', value: stats.standard, icon: <GitMerge size={18} />, color: '#0ea5e9', to: '/tickets?type=Standard' },
    { key: 'hotfix', label: 'Production Hotfixes', value: stats.hotfixes, icon: <Flame size={18} />, color: '#ef4444', to: '/hotfixes' },
    { key: 'backports', label: 'Pending Backports', value: stats.pendingBackports, icon: <ArrowLeftRight size={18} />, color: '#f59e0b', to: '/hotfixes' },
    { key: 'synced', label: 'Fully Synchronized', value: stats.fullySynced, icon: <CheckCircle2 size={18} />, color: '#22c55e', to: '/tickets?sync=Fully%20Synced' },
    { key: 'overdue', label: 'Overdue Hotfixes', value: stats.overdueHotfixes, icon: <Timer size={18} />, color: '#dc2626', to: '/aging' },
    { key: 'actions', label: 'Pending Actions', value: stats.pendingActions, icon: <ListChecks size={18} />, color: '#d97706', to: '/actions' },
  ];

  const outstanding = views
    .filter(isOutstandingHotfix)
    .sort((a, b) => (b.daysPending ?? 0) - (a.daysPending ?? 0));

  return (
    <Box>
      <Box sx={{ mb: 3 }}>
        <Typography variant="h4" gutterBottom>
          Overview
        </Typography>
        <Typography variant="body2" color="text.secondary">
          Which production hotfixes have not yet been propagated to Testing and Regression?
        </Typography>
      </Box>

      <Grid container spacing={2} sx={{ mb: 3.5 }}>
        {cards.map((c) => (
          <Grid item xs={6} sm={4} md={3} key={c.key}>
            <Card
              sx={{
                position: 'relative',
                overflow: 'hidden',
                '&:hover': {
                  transform: 'translateY(-2px)',
                  boxShadow: 3,
                  borderColor: `${c.color}55`,
                },
                '&::before': {
                  content: '""',
                  position: 'absolute',
                  inset: 0,
                  background: `radial-gradient(120% 100% at 100% 0%, ${c.color}14 0%, transparent 60%)`,
                  pointerEvents: 'none',
                },
              }}
            >
              <CardActionArea onClick={() => navigate(c.to)} sx={{ position: 'relative' }}>
                <CardContent sx={{ py: 1.75, px: 2 }}>
                  <Stack direction="row" justifyContent="space-between" alignItems="flex-start">
                    <Typography
                      variant="caption"
                      color="text.secondary"
                      sx={{ fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em' }}
                    >
                      {c.label}
                    </Typography>
                    <Box
                      sx={{
                        width: 30,
                        height: 30,
                        borderRadius: 2,
                        display: 'grid',
                        placeItems: 'center',
                        color: c.color,
                        bgcolor: `${c.color}18`,
                      }}
                    >
                      {c.icon}
                    </Box>
                  </Stack>
                  <Typography variant="h3" sx={{ mt: 0.75, color: c.color, lineHeight: 1.1 }}>
                    {c.value}
                  </Typography>
                </CardContent>
              </CardActionArea>
            </Card>
          </Grid>
        ))}
      </Grid>

      {outstanding.length > 0 && (
        <Alert severity="warning" sx={{ mb: 2.5 }}>
          <strong>{outstanding.length}</strong> production hotfix(es) deployed but not fully synchronized with
          Testing/Regression.
        </Alert>
      )}

      <Typography variant="h5" gutterBottom sx={{ mb: 1.5 }}>
        Outstanding Hotfixes
        <Typography component="span" variant="caption" color="text.secondary" sx={{ ml: 1 }}>
          oldest first
        </Typography>
      </Typography>
      <Stack spacing={1.25}>
        {outstanding.length === 0 && (
          <Card>
            <CardContent>
              <Typography color="text.secondary">No outstanding hotfixes. Everything is synchronized. 🎉</Typography>
            </CardContent>
          </Card>
        )}
        {outstanding.map((v) => (
          <Card
            key={v.ticket.id}
            sx={{
              '&:hover': { boxShadow: 2, borderColor: 'primary.main' },
            }}
          >
            <CardActionArea onClick={() => navigate(`/tickets/${v.ticket.id}`)}>
              <CardContent sx={{ py: 1.5, px: 2 }}>
                <Stack direction="row" spacing={1.5} alignItems="center" flexWrap="wrap" useFlexGap>
                  <Typography fontWeight={700} sx={{ fontFamily: 'ui-monospace, monospace', fontSize: 13 }}>
                    {v.ticket.ticketId}
                  </Typography>
                  <ChangeTypeChip type={v.ticket.changeType} />
                  <Typography variant="body2" sx={{ flex: 1, minWidth: 200 }} noWrap>
                    {v.ticket.description}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    Deployed {formatDate(v.productionDeployedAt)}
                  </Typography>
                  <Typography variant="caption" fontWeight={700}>
                    {v.daysPending}d pending
                  </Typography>
                  <AgingStatusChip status={v.agingStatus} />
                  <Typography variant="caption" color="error.main">
                    Pending: {v.pendingBranches.join(', ')}
                  </Typography>
                </Stack>
              </CardContent>
            </CardActionArea>
          </Card>
        ))}
      </Stack>
    </Box>
  );
}
