import { useEffect, useState } from 'react';
import {
  Box,
  Button,
  Checkbox,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControlLabel,
  FormGroup,
  MenuItem,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import type { BranchName, ChangeType, Ticket } from '../types/models';
import { HOTFIX_BRANCHES, STANDARD_BRANCHES } from '../types/models';
import { createTicket, updateTicket } from '../storage/dataService';
import { fromDateInput, toDateInput } from '../utils/helpers';

export function TicketFormDialog({
  open,
  onClose,
  onSaved,
  ticket,
}: {
  open: boolean;
  onClose: () => void;
  onSaved: () => void | Promise<void>;
  ticket?: Ticket;
}) {
  const isEdit = !!ticket;
  const [ticketId, setTicketId] = useState('');
  const [jiraUrl, setJiraUrl] = useState('');
  const [description, setDescription] = useState('');
  const [changeType, setChangeType] = useState<ChangeType>('Standard');
  const [developer, setDeveloper] = useState('');
  const [followUpDate, setFollowUpDate] = useState('');
  const [notes, setNotes] = useState('');
  const [required, setRequired] = useState<BranchName[]>(STANDARD_BRANCHES);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    if (ticket) {
      setTicketId(ticket.ticketId);
      setJiraUrl(ticket.jiraUrl);
      setDescription(ticket.description);
      setChangeType(ticket.changeType);
      setDeveloper(ticket.developer);
      setFollowUpDate(toDateInput(ticket.followUpDate));
      setNotes(ticket.notes);
    } else {
      setTicketId('');
      setJiraUrl('');
      setDescription('');
      setChangeType('Standard');
      setDeveloper('');
      setFollowUpDate('');
      setNotes('');
    }
    setRequired(changeType === 'Hotfix' ? HOTFIX_BRANCHES : STANDARD_BRANCHES);
    setError('');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, ticket]);

  const branchOptions = changeType === 'Hotfix' ? HOTFIX_BRANCHES : STANDARD_BRANCHES;

  const toggleBranch = (b: BranchName) => {
    setRequired((prev) => (prev.includes(b) ? prev.filter((x) => x !== b) : [...prev, b]));
  };

  const handleSave = async () => {
    if (!ticketId.trim()) return setError('Ticket ID is required');
    if (!description.trim()) return setError('Description is required');
    if (!developer.trim()) return setError('Developer is required');
    const input = {
      ticketId: ticketId.trim(),
      jiraUrl: jiraUrl.trim() || `https://jira.example.com/browse/${ticketId.trim()}`,
      description: description.trim(),
      changeType,
      developer: developer.trim(),
      followUpDate: fromDateInput(followUpDate),
      notes,
      requiredBranches: required,
    };
    if (isEdit && ticket) {
      await updateTicket(ticket, input, developer.trim());
    } else {
      await createTicket(input);
    }
    await onSaved();
    onClose();
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle>{isEdit ? 'Edit Ticket' : 'Add Ticket'}</DialogTitle>
      <DialogContent>
        <Stack spacing={2} sx={{ mt: 1 }}>
          <Stack direction="row" spacing={2}>
            <TextField label="Jira Ticket ID" value={ticketId} onChange={(e) => setTicketId(e.target.value)} size="small" fullWidth placeholder="MDMF-12345" />
            <TextField label="Jira URL" value={jiraUrl} onChange={(e) => setJiraUrl(e.target.value)} size="small" fullWidth placeholder="https://jira…/browse/MDMF-12345" />
          </Stack>
          <TextField label="Description" value={description} onChange={(e) => setDescription(e.target.value)} size="small" fullWidth multiline minRows={2} />
          <Stack direction="row" spacing={2}>
            <TextField select label="Change Type" value={changeType} onChange={(e) => { const v = e.target.value as ChangeType; setChangeType(v); setRequired(v === 'Hotfix' ? HOTFIX_BRANCHES : STANDARD_BRANCHES); }} size="small" fullWidth>
              <MenuItem value="Standard">Standard</MenuItem>
              <MenuItem value="Hotfix">Hotfix</MenuItem>
            </TextField>
            <TextField label="Developer" value={developer} onChange={(e) => setDeveloper(e.target.value)} size="small" fullWidth />
          </Stack>
          <TextField label="Follow-up Date" type="date" value={followUpDate} onChange={(e) => setFollowUpDate(e.target.value)} size="small" fullWidth InputLabelProps={{ shrink: true }} />
          <TextField label="Notes" value={notes} onChange={(e) => setNotes(e.target.value)} size="small" fullWidth multiline minRows={2} />
          <Box>
            <Typography variant="subtitle2" gutterBottom>
              Required Branches
            </Typography>
            <FormGroup row>
              {branchOptions.map((b) => (
                <FormControlLabel
                  key={b}
                  control={<Checkbox size="small" checked={required.includes(b)} onChange={() => toggleBranch(b)} />}
                  label={<Typography variant="body2">{b}</Typography>}
                />
              ))}
            </FormGroup>
          </Box>
          {error && <Typography color="error" variant="body2">{error}</Typography>}
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Cancel</Button>
        <Button variant="contained" onClick={handleSave}>
          {isEdit ? 'Save' : 'Create'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
