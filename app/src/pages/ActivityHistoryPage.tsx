import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box,
  Card,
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
} from '@mui/material';
import { useApp } from '../state/AppContext';
import { formatDateTime } from '../utils/helpers';

export function ActivityHistoryPage() {
  const { data, views } = useApp();
  const navigate = useNavigate();
  const [ticketFilter, setTicketFilter] = useState('');
  const [actionFilter, setActionFilter] = useState('');

  const ticketLabel = (id: string) => views.find((v) => v.ticket.id === id)?.ticket.ticketId ?? '—';
  const actionTypes = useMemo(() => Array.from(new Set(data.activities.map((a) => a.actionType))).sort(), [data.activities]);

  const rows = useMemo(() => {
    let list = [...data.activities];
    if (ticketFilter) list = list.filter((a) => a.ticketId === ticketFilter);
    if (actionFilter) list = list.filter((a) => a.actionType === actionFilter);
    return list.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
  }, [data.activities, ticketFilter, actionFilter]);

  return (
    <Box>
      <Typography variant="h4" gutterBottom>
        Activity History
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
        Complete audit trail of every status change across all tickets.
      </Typography>

      <Stack direction="row" spacing={1} sx={{ mb: 2 }} flexWrap="wrap" useFlexGap>
        <TextField select size="small" label="Ticket" value={ticketFilter} onChange={(e) => setTicketFilter(e.target.value)} sx={{ minWidth: 160 }}>
          <MenuItem value="">All</MenuItem>
          {views.map((v) => (
            <MenuItem key={v.ticket.id} value={v.ticket.id}>{v.ticket.ticketId}</MenuItem>
          ))}
        </TextField>
        <TextField select size="small" label="Action" value={actionFilter} onChange={(e) => setActionFilter(e.target.value)} sx={{ minWidth: 180 }}>
          <MenuItem value="">All</MenuItem>
          {actionTypes.map((a) => (
            <MenuItem key={a} value={a}>{a}</MenuItem>
          ))}
        </TextField>
      </Stack>

      <TableContainer component={Card} variant="outlined">
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>Timestamp</TableCell>
              <TableCell>Ticket</TableCell>
              <TableCell>Action</TableCell>
              <TableCell>Description</TableCell>
              <TableCell>Change</TableCell>
              <TableCell>Developer</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {rows.map((a) => (
              <TableRow key={a.id} hover>
                <TableCell sx={{ whiteSpace: 'nowrap' }}>{formatDateTime(a.timestamp)}</TableCell>
                <TableCell>
                  <Typography component="span" sx={{ cursor: 'pointer', color: 'primary.main' }} onClick={() => navigate(`/tickets/${a.ticketId}`)}>
                    {ticketLabel(a.ticketId)}
                  </Typography>
                </TableCell>
                <TableCell>{a.actionType}</TableCell>
                <TableCell>{a.description}</TableCell>
                <TableCell>
                  {a.oldValue || a.newValue ? (
                    <Typography variant="caption">
                      {a.oldValue || '—'} → {a.newValue || '—'}
                    </Typography>
                  ) : '—'}
                </TableCell>
                <TableCell>{a.developer}</TableCell>
              </TableRow>
            ))}
            {rows.length === 0 && (
              <TableRow>
                <TableCell colSpan={6} align="center" sx={{ py: 4 }}>
                  <Typography color="text.secondary">No activity recorded.</Typography>
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </TableContainer>
    </Box>
  );
}
