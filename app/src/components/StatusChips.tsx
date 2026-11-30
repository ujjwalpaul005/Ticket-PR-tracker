import React from 'react';
import { Chip } from '@mui/material';
import type { AgingStatus, ChangeType, DeploymentStatus, PRStatus, SyncStatus } from '../types/models';

type ChipColor = 'default' | 'primary' | 'secondary' | 'success' | 'error' | 'info' | 'warning';

const prColors: Record<PRStatus, ChipColor> = {
  Open: 'info',
  Merged: 'success',
  Closed: 'default',
  Draft: 'warning',
};

export function PRStatusChip({ status }: { status: PRStatus }) {
  return <Chip size="small" label={status} color={prColors[status]} variant={status === 'Closed' ? 'outlined' : 'filled'} />;
}

const syncColors: Record<SyncStatus, ChipColor> = {
  'Not Started': 'default',
  'In Progress': 'info',
  Pending: 'warning',
  Completed: 'success',
  Failed: 'error',
  'Not Required': 'default',
};

export function SyncStatusChip({ status }: { status: SyncStatus }) {
  return (
    <Chip
      size="small"
      label={status}
      color={syncColors[status]}
      variant={status === 'Not Required' || status === 'Not Started' ? 'outlined' : 'filled'}
    />
  );
}

const deployColors: Record<DeploymentStatus, ChipColor> = {
  Pending: 'warning',
  Deployed: 'success',
  Failed: 'error',
  'Rolled Back': 'default',
};

export function DeploymentStatusChip({ status }: { status: DeploymentStatus }) {
  return <Chip size="small" label={status} color={deployColors[status]} />;
}

const agingColors: Record<AgingStatus, ChipColor> = {
  Recent: 'success',
  'Attention Required': 'info',
  Overdue: 'warning',
  Critical: 'error',
  Synced: 'default',
};

export function AgingStatusChip({ status }: { status: AgingStatus }) {
  return (
    <Chip
      size="small"
      label={status}
      color={agingColors[status]}
      variant={status === 'Synced' ? 'outlined' : 'filled'}
    />
  );
}

export function ChangeTypeChip({ type }: { type: ChangeType }) {
  return (
    <Chip
      size="small"
      label={type}
      color={type === 'Hotfix' ? 'error' : 'primary'}
      variant={type === 'Hotfix' ? 'filled' : 'outlined'}
    />
  );
}

const overallColors: Record<string, ChipColor> = {
  'Fully Synced': 'success',
  'Pending Backport': 'error',
  'In Progress': 'info',
  'Not Started': 'default',
  Failed: 'error',
};

export function OverallStatusChip({ status }: { status: string }) {
  return (
    <Chip
      size="small"
      label={status}
      color={overallColors[status] ?? 'default'}
      variant={status === 'Not Started' ? 'outlined' : 'filled'}
    />
  );
}
