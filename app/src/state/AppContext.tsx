import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { Settings, TicketView } from '../types/models';
import { DEFAULT_SETTINGS } from '../types/models';
import type { AppData } from '../storage/dataService';
import {
  bundleFor,
  clearAllData,
  importData,
  loadAll,
  resetToSeed,
  saveSettings,
  seedIfEmpty,
} from '../storage/dataService';
import { buildTicketView } from '../logic/sync';

interface AppContextValue {
  loading: boolean;
  data: AppData;
  views: TicketView[];
  settings: Settings;
  refresh: () => Promise<void>;
  setTheme: (theme: 'light' | 'dark') => Promise<void>;
  updateSettings: (settings: Settings) => Promise<void>;
  resetDemo: () => Promise<void>;
  wipeAll: () => Promise<void>;
  importAll: (data: Partial<AppData>) => Promise<void>;
}

const emptyData: AppData = {
  tickets: [],
  prs: [],
  branches: [],
  deployments: [],
  activities: [],
  followUps: [],
  settings: DEFAULT_SETTINGS,
};

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [data, setData] = useState<AppData>(emptyData);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    const d = await loadAll();
    setData(d);
  }, []);

  useEffect(() => {
    (async () => {
      await seedIfEmpty();
      await refresh();
      setLoading(false);
    })();
  }, [refresh]);

  const views = useMemo(() => {
    const thresholds = data.settings.agingThresholds;
    return data.tickets.map((t) => buildTicketView(bundleFor(t, data), thresholds));
  }, [data]);

  const setTheme = useCallback(
    async (theme: 'light' | 'dark') => {
      const next = { ...data.settings, theme };
      await saveSettings(next);
      setData((d) => ({ ...d, settings: next }));
    },
    [data.settings],
  );

  const updateSettings = useCallback(async (settings: Settings) => {
    await saveSettings(settings);
    setData((d) => ({ ...d, settings }));
  }, []);

  const resetDemo = useCallback(async () => {
    await resetToSeed();
    await refresh();
  }, [refresh]);

  const wipeAll = useCallback(async () => {
    await clearAllData();
    await refresh();
  }, [refresh]);

  const importAll = useCallback(
    async (incoming: Partial<AppData>) => {
      await importData(incoming);
      await refresh();
    },
    [refresh],
  );

  const value: AppContextValue = {
    loading,
    data,
    views,
    settings: data.settings,
    refresh,
    setTheme,
    updateSettings,
    resetDemo,
    wipeAll,
    importAll,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}
