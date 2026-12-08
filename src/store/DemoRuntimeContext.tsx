import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';

export type DemoNetworkMode = 'online' | 'slow' | 'offline';

interface DemoRuntimeContextValue {
  networkMode: DemoNetworkMode;
  setNetworkMode: (mode: DemoNetworkMode) => void;
  activeScenarioId: string | null;
  setActiveScenarioId: (id: string | null) => void;
  resetRuntime: () => void;
}

const DemoRuntimeContext = createContext<DemoRuntimeContextValue | null>(null);

/**
 * Session-only switches used by the Demo Center. Nothing here is persisted to
 * real accounts: it only changes how demonstrations present connectivity.
 */
export function DemoRuntimeProvider({ children }: { children: React.ReactNode }) {
  const [networkMode, setNetworkModeState] = useState<DemoNetworkMode>('online');
  const [activeScenarioId, setActiveScenarioId] = useState<string | null>(null);

  const setNetworkMode = useCallback((mode: DemoNetworkMode) => setNetworkModeState(mode), []);
  const resetRuntime = useCallback(() => {
    setNetworkModeState('online');
    setActiveScenarioId(null);
  }, []);

  const value = useMemo(
    () => ({ networkMode, setNetworkMode, activeScenarioId, setActiveScenarioId, resetRuntime }),
    [networkMode, setNetworkMode, activeScenarioId, resetRuntime]
  );

  return <DemoRuntimeContext.Provider value={value}>{children}</DemoRuntimeContext.Provider>;
}

export function useDemoRuntime() {
  const ctx = useContext(DemoRuntimeContext);
  if (!ctx) throw new Error('useDemoRuntime must be used inside DemoRuntimeProvider');
  return ctx;
}
