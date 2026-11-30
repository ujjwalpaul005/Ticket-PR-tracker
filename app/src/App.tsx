import { useMemo } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { CssBaseline, ThemeProvider, Box, CircularProgress } from '@mui/material';
import { AppProvider, useApp } from './state/AppContext';
import { buildTheme } from './theme';
import { Layout } from './components/Layout';
import { OverviewPage } from './pages/OverviewPage';
import { TicketsPage } from './pages/TicketsPage';
import { HotfixTrackerPage } from './pages/HotfixTrackerPage';
import { AgingMonitorPage } from './pages/AgingMonitorPage';
import { PendingActionsPage } from './pages/PendingActionsPage';
import { ActivityHistoryPage } from './pages/ActivityHistoryPage';
import { SettingsPage } from './pages/SettingsPage';
import { TicketDetailPage } from './pages/TicketDetailPage';

function Shell() {
  const { settings, loading } = useApp();
  const theme = useMemo(() => buildTheme(settings.theme), [settings.theme]);

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      {loading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh' }}>
          <CircularProgress />
        </Box>
      ) : (
        <Layout>
          <Routes>
            <Route path="/" element={<OverviewPage />} />
            <Route path="/tickets" element={<TicketsPage />} />
            <Route path="/tickets/:id" element={<TicketDetailPage />} />
            <Route path="/hotfixes" element={<HotfixTrackerPage />} />
            <Route path="/aging" element={<AgingMonitorPage />} />
            <Route path="/actions" element={<PendingActionsPage />} />
            <Route path="/activity" element={<ActivityHistoryPage />} />
            <Route path="/settings" element={<SettingsPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Layout>
      )}
    </ThemeProvider>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AppProvider>
        <Shell />
      </AppProvider>
    </BrowserRouter>
  );
}
