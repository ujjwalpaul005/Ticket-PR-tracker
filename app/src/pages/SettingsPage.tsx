import { useRef, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Divider,
  MenuItem,
  Snackbar,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { Download, Upload, RotateCcw, Trash2 } from 'lucide-react';
import { useApp } from '../state/AppContext';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { downloadFile, toCSV } from '../utils/helpers';
import type { AppData } from '../storage/dataService';

export function SettingsPage() {
  const { settings, updateSettings, data, views, resetDemo, wipeAll, importAll } = useApp();
  const [thresholds, setThresholds] = useState(settings.agingThresholds);
  const [jiraBase, setJiraBase] = useState(settings.jiraBaseUrl);
  const [githubBase, setGithubBase] = useState(settings.githubBaseUrl);
  const [confirmReset, setConfirmReset] = useState(false);
  const [confirmWipe, setConfirmWipe] = useState(false);
  const [toast, setToast] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  const save = async () => {
    await updateSettings({ ...settings, agingThresholds: thresholds, jiraBaseUrl: jiraBase, githubBaseUrl: githubBase });
    setToast('Settings saved');
  };

  const exportJSON = () => {
    const payload: AppData = { ...data, settings };
    downloadFile(`release-traceability-${Date.now()}.json`, JSON.stringify(payload, null, 2), 'application/json');
  };

  const exportTicketsCSV = () => {
    const rows = views.map((v) => ({
      TicketID: v.ticket.ticketId,
      Description: v.ticket.description,
      ChangeType: v.ticket.changeType,
      Developer: v.ticket.developer,
      PendingBranches: v.pendingBranches.join('; '),
      SyncStatus: v.isFullySynced ? 'Fully Synced' : 'Pending',
      ProductionStatus: v.productionDeployment?.deploymentStatus ?? '',
      ProductionDate: v.productionDeployedAt ?? '',
      DaysPending: v.daysPending ?? '',
      AgingStatus: v.agingStatus,
      FollowUpDate: v.ticket.followUpDate ?? '',
      CreatedAt: v.ticket.createdAt,
      UpdatedAt: v.ticket.updatedAt,
    }));
    downloadFile(`tickets-${Date.now()}.csv`, toCSV(rows), 'text/csv');
  };

  const exportPRsCSV = () => {
    const rows = data.prs.map((p) => {
      const t = views.find((v) => v.ticket.id === p.ticketId);
      return {
        TicketID: t?.ticket.ticketId ?? '',
        PRNumber: p.prNumber,
        PRTitle: p.prTitle,
        PRUrl: p.prUrl,
        SourceBranch: p.sourceBranch,
        TargetBranch: p.targetBranch,
        Status: p.status,
        CreatedAt: p.createdAt,
        MergedAt: p.mergedAt ?? '',
        Notes: p.notes,
      };
    });
    downloadFile(`pull-requests-${Date.now()}.csv`, toCSV(rows), 'text/csv');
  };

  const handleImport = async (file: File) => {
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.tickets)) {
        throw new Error('Invalid format: expected an object with a "tickets" array.');
      }
      await importAll(parsed as Partial<AppData>);
      setToast('Data imported successfully');
    } catch (e) {
      setToast(`Import failed: ${(e as Error).message}`);
    }
  };

  return (
    <Box>
      <Typography variant="h4" gutterBottom>
        Settings
      </Typography>

      <Stack spacing={2} sx={{ maxWidth: 760 }}>
        <Card variant="outlined">
          <CardContent>
            <Typography variant="h6" gutterBottom>
              Aging Thresholds (days)
            </Typography>
            <Stack direction="row" spacing={2}>
              <TextField label="Recent ≤" type="number" size="small" value={thresholds.recentMaxDays} onChange={(e) => setThresholds({ ...thresholds, recentMaxDays: Number(e.target.value) })} />
              <TextField label="Attention ≤" type="number" size="small" value={thresholds.attentionMaxDays} onChange={(e) => setThresholds({ ...thresholds, attentionMaxDays: Number(e.target.value) })} />
              <TextField label="Overdue ≤" type="number" size="small" value={thresholds.overdueMaxDays} onChange={(e) => setThresholds({ ...thresholds, overdueMaxDays: Number(e.target.value) })} />
            </Stack>
            <Typography variant="caption" color="text.secondary">
              Beyond the Overdue threshold, hotfixes are marked Critical.
            </Typography>
          </CardContent>
        </Card>

        <Card variant="outlined">
          <CardContent>
            <Typography variant="h6" gutterBottom>
              Integration URLs (future)
            </Typography>
            <Stack spacing={2}>
              <TextField label="Jira Base URL" size="small" value={jiraBase} onChange={(e) => setJiraBase(e.target.value)} />
              <TextField label="GitHub Base URL" size="small" value={githubBase} onChange={(e) => setGithubBase(e.target.value)} />
            </Stack>
          </CardContent>
        </Card>

        <Button variant="contained" onClick={save} sx={{ alignSelf: 'flex-start' }}>
          Save Settings
        </Button>

        <Divider />

        <Card variant="outlined">
          <CardContent>
            <Typography variant="h6" gutterBottom>
              Data
            </Typography>
            <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
              <Button startIcon={<Download size={16} />} variant="outlined" onClick={exportJSON}>
                Export JSON
              </Button>
              <Button startIcon={<Download size={16} />} variant="outlined" onClick={exportTicketsCSV}>
                Export Tickets CSV
              </Button>
              <Button startIcon={<Download size={16} />} variant="outlined" onClick={exportPRsCSV}>
                Export PRs CSV
              </Button>
              <Button startIcon={<Upload size={16} />} variant="outlined" onClick={() => fileRef.current?.click()}>
                Import JSON
              </Button>
              <input
                ref={fileRef}
                type="file"
                accept="application/json"
                hidden
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) handleImport(f);
                  e.target.value = '';
                }}
              />
            </Stack>
            <Stack direction="row" spacing={1} sx={{ mt: 2 }} flexWrap="wrap" useFlexGap>
              <Button startIcon={<RotateCcw size={16} />} color="warning" variant="outlined" onClick={() => setConfirmReset(true)}>
                Reset to Demo Data
              </Button>
              <Button startIcon={<Trash2 size={16} />} color="error" variant="outlined" onClick={() => setConfirmWipe(true)}>
                Delete All Data
              </Button>
            </Stack>
          </CardContent>
        </Card>
      </Stack>

      <ConfirmDialog
        open={confirmReset}
        title="Reset to demo data?"
        message="All current data will be replaced with the sample demo records."
        confirmLabel="Reset"
        onCancel={() => setConfirmReset(false)}
        onConfirm={async () => {
          await resetDemo();
          setConfirmReset(false);
          setToast('Demo data restored');
        }}
      />
      <ConfirmDialog
        open={confirmWipe}
        title="Delete all data?"
        message="This permanently removes every ticket, PR, deployment and activity log."
        confirmLabel="Delete All"
        onCancel={() => setConfirmWipe(false)}
        onConfirm={async () => {
          await wipeAll();
          setConfirmWipe(false);
          setToast('All data deleted');
        }}
      />

      <Snackbar open={!!toast} autoHideDuration={3000} onClose={() => setToast('')} message={toast} />
    </Box>
  );
}
