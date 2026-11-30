import { useEffect, useState } from 'react';
import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  MenuItem,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import type { BranchName, PRStatus, PullRequest } from '../types/models';
import { ALL_BRANCHES } from '../types/models';
import { savePR } from '../storage/dataService';
import { fromDateInput, nowISO, toDateInput, uid } from '../utils/helpers';

export function PRFormDialog({
  open,
  onClose,
  onSaved,
  ticketId,
  pr,
  defaultBranch,
}: {
  open: boolean;
  onClose: () => void;
  onSaved: () => void | Promise<void>;
  ticketId: string;
  pr?: PullRequest;
  defaultBranch?: string;
}) {
  const isEdit = !!pr;
  const [prNumber, setPrNumber] = useState('');
  const [prTitle, setPrTitle] = useState('');
  const [prUrl, setPrUrl] = useState('');
  const [sourceBranch, setSourceBranch] = useState('');
  const [targetBranch, setTargetBranch] = useState<BranchName>('Testing');
  const [status, setStatus] = useState<PRStatus>('Open');
  const [createdAt, setCreatedAt] = useState('');
  const [mergedAt, setMergedAt] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    if (pr) {
      setPrNumber(pr.prNumber);
      setPrTitle(pr.prTitle);
      setPrUrl(pr.prUrl);
      setSourceBranch(pr.sourceBranch);
      setTargetBranch(pr.targetBranch);
      setStatus(pr.status);
      setCreatedAt(toDateInput(pr.createdAt));
      setMergedAt(toDateInput(pr.mergedAt));
      setNotes(pr.notes);
    } else {
      setPrNumber('');
      setPrTitle('');
      setPrUrl('');
      setSourceBranch('');
      setTargetBranch((defaultBranch as BranchName) ?? 'Testing');
      setStatus('Open');
      setCreatedAt(toDateInput(nowISO()));
      setMergedAt('');
      setNotes('');
    }
    setError('');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, pr]);

  const handleSave = async () => {
    if (!prNumber.trim()) return setError('PR number is required');
    if (!prTitle.trim()) return setError('PR title is required');
    const record: PullRequest = {
      id: pr?.id ?? uid('pr_'),
      ticketId,
      prNumber: prNumber.trim(),
      prTitle: prTitle.trim(),
      prUrl: prUrl.trim() || `https://github.com/example/repo/pull/${prNumber.trim()}`,
      sourceBranch: sourceBranch.trim(),
      targetBranch,
      status,
      createdAt: fromDateInput(createdAt) ?? nowISO(),
      mergedAt: status === 'Merged' ? fromDateInput(mergedAt) ?? nowISO() : null,
      notes,
    };
    await savePR(record, 'local-user', !isEdit);
    await onSaved();
    onClose();
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle>{isEdit ? 'Edit PR' : 'Add PR'}</DialogTitle>
      <DialogContent>
        <Stack spacing={2} sx={{ mt: 1 }}>
          <Stack direction="row" spacing={2}>
            <TextField label="PR Number" value={prNumber} onChange={(e) => setPrNumber(e.target.value)} size="small" fullWidth />
            <TextField label="PR URL" value={prUrl} onChange={(e) => setPrUrl(e.target.value)} size="small" fullWidth />
          </Stack>
          <TextField label="PR Title" value={prTitle} onChange={(e) => setPrTitle(e.target.value)} size="small" fullWidth />
          <Stack direction="row" spacing={2}>
            <TextField label="Source Branch" value={sourceBranch} onChange={(e) => setSourceBranch(e.target.value)} size="small" fullWidth />
            <TextField select label="Target Branch" value={targetBranch} onChange={(e) => setTargetBranch(e.target.value as BranchName)} size="small" fullWidth>
              {ALL_BRANCHES.map((b) => (
                <MenuItem key={b} value={b}>{b}</MenuItem>
              ))}
            </TextField>
          </Stack>
          <Stack direction="row" spacing={2}>
            <TextField select label="Status" value={status} onChange={(e) => setStatus(e.target.value as PRStatus)} size="small" fullWidth>
              {['Open', 'Merged', 'Closed', 'Draft'].map((s) => (
                <MenuItem key={s} value={s}>{s}</MenuItem>
              ))}
            </TextField>
            <TextField label="Created" type="date" value={createdAt} onChange={(e) => setCreatedAt(e.target.value)} size="small" fullWidth InputLabelProps={{ shrink: true }} />
            <TextField label="Merged" type="date" value={mergedAt} onChange={(e) => setMergedAt(e.target.value)} size="small" fullWidth InputLabelProps={{ shrink: true }} disabled={status !== 'Merged'} />
          </Stack>
          <TextField label="Notes" value={notes} onChange={(e) => setNotes(e.target.value)} size="small" fullWidth multiline minRows={2} />
          {error && <Typography color="error" variant="body2">{error}</Typography>}
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Cancel</Button>
        <Button variant="contained" onClick={handleSave}>{isEdit ? 'Save' : 'Add PR'}</Button>
      </DialogActions>
    </Dialog>
  );
}
