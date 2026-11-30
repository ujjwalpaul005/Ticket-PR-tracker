import { Box, Chip, Stack, Tooltip, Typography } from '@mui/material';
import { Check, Clock, X, MinusCircle, Loader } from 'lucide-react';
import type { BranchName, BranchSynchronization, PullRequest } from '../types/models';
import { isBranchSynchronized } from '../logic/sync';

type VisualState = 'completed' | 'pending' | 'in-progress' | 'not-required' | 'failed';

function stateOf(branch: BranchSynchronization | undefined, prs: PullRequest[]): VisualState {
  if (!branch) return 'pending';
  if (!branch.isRequired) return 'not-required';
  if (branch.status === 'Failed') return 'failed';
  if (isBranchSynchronized(branch, prs)) return 'completed';
  if (branch.status === 'In Progress') return 'in-progress';
  return 'pending';
}

const COLORS: Record<VisualState, string> = {
  completed: '#22c55e',
  pending: '#f59e0b',
  'in-progress': '#0ea5e9',
  'not-required': '#9ca3af',
  failed: '#ef4444',
};

const LABELS: Record<VisualState, string> = {
  completed: 'Completed',
  pending: 'Pending',
  'in-progress': 'In Progress',
  'not-required': 'Not Required',
  failed: 'Failed',
};

function StateIcon({ state }: { state: VisualState }) {
  const size = 14;
  switch (state) {
    case 'completed':
      return <Check size={size} />;
    case 'in-progress':
      return <Loader size={size} />;
    case 'not-required':
      return <MinusCircle size={size} />;
    case 'failed':
      return <X size={size} />;
    default:
      return <Clock size={size} />;
  }
}

export function BranchFlow({
  branches,
  prs,
  order,
}: {
  branches: BranchSynchronization[];
  prs: PullRequest[];
  order: BranchName[];
}) {
  return (
    <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 0.5 }}>
      {order.map((name, idx) => {
        const branch = branches.find((b) => b.branchName === name);
        const state = stateOf(branch, prs);
        const color = COLORS[state];
        return (
          <Box key={name} sx={{ display: 'flex', alignItems: 'center' }}>
            <Tooltip
              title={
                branch && !branch.isRequired
                  ? `Not required${branch.notRequiredReason ? `: ${branch.notRequiredReason}` : ''}`
                  : LABELS[state]
              }
            >
              <Chip
                size="small"
                icon={<Box sx={{ display: 'flex', ml: 0.5 }}><StateIcon state={state} /></Box>}
                label={name}
                sx={{
                  bgcolor: `${color}1f`,
                  color,
                  border: `1px solid ${color}55`,
                  fontWeight: 650,
                  '& .MuiChip-icon': { color },
                }}
              />
            </Tooltip>
            {idx < order.length - 1 && (
              <Typography sx={{ mx: 0.5, color: 'text.disabled', fontSize: 13 }}>→</Typography>
            )}
          </Box>
        );
      })}
    </Box>
  );
}

export function BranchLegend() {
  return (
    <Stack direction="row" spacing={1.5} flexWrap="wrap" useFlexGap>
      {(Object.keys(LABELS) as VisualState[]).map((s) => (
        <Stack key={s} direction="row" spacing={0.5} alignItems="center">
          <Box sx={{ width: 10, height: 10, borderRadius: '50%', bgcolor: COLORS[s] }} />
          <Typography variant="caption" color="text.secondary">
            {LABELS[s]}
          </Typography>
        </Stack>
      ))}
    </Stack>
  );
}
