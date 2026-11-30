import React, { useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import {
  AppBar,
  Box,
  Divider,
  Drawer,
  IconButton,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Stack,
  Toolbar,
  Tooltip,
  Typography,
  useMediaQuery,
  useTheme,
  Badge,
} from '@mui/material';
import {
  LayoutDashboard,
  Ticket as TicketIcon,
  Flame,
  Timer,
  ListChecks,
  History,
  Settings as SettingsIcon,
  Menu as MenuIcon,
  Moon,
  Sun,
  GitBranch,
} from 'lucide-react';
import { useApp } from '../state/AppContext';
import { isOutstandingHotfix } from '../logic/sync';

const DRAWER_WIDTH = 232;

const NAV = [
  { to: '/', label: 'Overview', icon: LayoutDashboard },
  { to: '/tickets', label: 'All Tickets', icon: TicketIcon },
  { to: '/hotfixes', label: 'Hotfix Tracker', icon: Flame, badge: 'hotfix' },
  { to: '/aging', label: 'Hotfix Aging Monitor', icon: Timer, badge: 'hotfix' },
  { to: '/actions', label: 'Pending Actions', icon: ListChecks, badge: 'actions' },
  { to: '/activity', label: 'Activity History', icon: History },
  { to: '/settings', label: 'Settings', icon: SettingsIcon },
];

export function Layout({ children }: { children: React.ReactNode }) {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  const [mobileOpen, setMobileOpen] = useState(false);
  const { views, settings, setTheme } = useApp();
  const location = useLocation();

  const hotfixCount = views.filter(isOutstandingHotfix).length;
  const actionCount = views.filter((v) => !v.isFullySynced).length;

  const badgeFor = (kind?: string) => {
    if (kind === 'hotfix') return hotfixCount;
    if (kind === 'actions') return actionCount;
    return 0;
  };

  const drawer = (
    <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      <Toolbar sx={{ gap: 1.25, px: 2, minHeight: 60 }}>
        <Box
          sx={{
            width: 30,
            height: 30,
            borderRadius: 2,
            display: 'grid',
            placeItems: 'center',
            color: '#fff',
            background: 'linear-gradient(135deg, #4f46e5, #a855f7)',
            boxShadow: '0 4px 12px rgba(79,70,229,0.35)',
          }}
        >
          <GitBranch size={17} />
        </Box>
        <Box sx={{ minWidth: 0 }}>
          <Typography variant="subtitle1" fontWeight={700} noWrap lineHeight={1.15}>
            Release Trace
          </Typography>
          <Typography variant="caption" color="text.secondary" noWrap>
            Hotfix propagation
          </Typography>
        </Box>
      </Toolbar>
      <Divider />
      <List sx={{ px: 1.25, py: 1.5, flex: 1 }}>
        {NAV.map((item) => {
          const Icon = item.icon;
          const count = badgeFor(item.badge);
          return (
            <ListItemButton
              key={item.to}
              component={NavLink}
              to={item.to}
              end={item.to === '/'}
              onClick={() => setMobileOpen(false)}
              sx={{
                mb: 0.4,
                py: 0.85,
                color: 'text.secondary',
                '&:hover': { color: 'text.primary' },
                '&.active': {
                  bgcolor: 'action.selected',
                  color: 'primary.main',
                  fontWeight: 650,
                  '& .MuiListItemIcon-root': { color: 'primary.main' },
                },
              }}
            >
              <ListItemIcon sx={{ minWidth: 34 }}>
                <Icon size={17} />
              </ListItemIcon>
              <ListItemText
                primary={item.label}
                primaryTypographyProps={{ fontSize: 13, fontWeight: 'inherit' }}
              />
              {count > 0 && (
                <Badge
                  badgeContent={count}
                  color={item.badge === 'hotfix' ? 'error' : 'warning'}
                  sx={{ '& .MuiBadge-badge': { fontSize: 10, height: 17, minWidth: 17 } }}
                />
              )}
            </ListItemButton>
          );
        })}
      </List>
      <Divider />
      <Box sx={{ p: 1.75 }}>
        <Stack direction="row" spacing={1} alignItems="center">
          <Box sx={{ width: 7, height: 7, borderRadius: '50%', bgcolor: 'success.main' }} />
          <Typography variant="caption" color="text.secondary">
            Local · IndexedDB
          </Typography>
        </Stack>
      </Box>
    </Box>
  );

  return (
    <Box sx={{ display: 'flex', minHeight: '100vh' }}>
      <AppBar
        position="fixed"
        color="transparent"
        elevation={0}
        sx={{
          width: { md: `calc(100% - ${DRAWER_WIDTH}px)` },
          ml: { md: `${DRAWER_WIDTH}px` },
          borderBottom: 1,
          borderColor: 'divider',
          bgcolor: (t) =>
            t.palette.mode === 'dark' ? 'rgba(19,26,38,0.82)' : 'rgba(255,255,255,0.82)',
          backdropFilter: 'saturate(180%) blur(12px)',
          WebkitBackdropFilter: 'saturate(180%) blur(12px)',
        }}
      >
        <Toolbar variant="dense" sx={{ minHeight: 60 }}>
          {isMobile && (
            <IconButton edge="start" onClick={() => setMobileOpen(true)} sx={{ mr: 1 }}>
              <MenuIcon size={20} />
            </IconButton>
          )}
          <Typography variant="h6" sx={{ flexGrow: 1 }}>
            {NAV.find((n) => (n.to === '/' ? location.pathname === '/' : location.pathname.startsWith(n.to)))?.label ??
              'Ticket Details'}
          </Typography>
          <Tooltip title="Toggle theme">
            <IconButton
              onClick={() => setTheme(settings.theme === 'dark' ? 'light' : 'dark')}
              sx={{ border: 1, borderColor: 'divider', borderRadius: 2.5 }}
            >
              {settings.theme === 'dark' ? <Sun size={17} /> : <Moon size={17} />}
            </IconButton>
          </Tooltip>
        </Toolbar>
      </AppBar>

      <Box component="nav" sx={{ width: { md: DRAWER_WIDTH }, flexShrink: { md: 0 } }}>
        {isMobile ? (
          <Drawer
            variant="temporary"
            open={mobileOpen}
            onClose={() => setMobileOpen(false)}
            ModalProps={{ keepMounted: true }}
            sx={{ '& .MuiDrawer-paper': { width: DRAWER_WIDTH } }}
          >
            {drawer}
          </Drawer>
        ) : (
          <Drawer
            variant="permanent"
            open
            sx={{
              '& .MuiDrawer-paper': {
                width: DRAWER_WIDTH,
                boxSizing: 'border-box',
                borderRight: 1,
                borderColor: 'divider',
                bgcolor: 'background.paper',
              },
            }}
          >
            {drawer}
          </Drawer>
        )}
      </Box>

      <Box
        component="main"
        sx={{
          flexGrow: 1,
          width: { md: `calc(100% - ${DRAWER_WIDTH}px)` },
          p: { xs: 2, md: 3.5 },
          mt: '60px',
          bgcolor: 'background.default',
          minHeight: 'calc(100vh - 60px)',
        }}
      >
        {children}
      </Box>
    </Box>
  );
}
