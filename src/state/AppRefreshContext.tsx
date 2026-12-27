import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';

interface AppRefreshValue {
  readonly revision: number;
  readonly bumpRevision: () => void;
}

const AppRefreshContext = createContext<AppRefreshValue | null>(null);

export function AppRefreshProvider({ children }: { children: React.ReactNode }) {
  const [revision, setRevision] = useState(0);
  const bumpRevision = useCallback(() => {
    setRevision((prev) => prev + 1);
  }, []);

  const value = useMemo(
    () => ({ revision, bumpRevision }),
    [revision, bumpRevision],
  );

  return (
    <AppRefreshContext.Provider value={value}>
      {children}
    </AppRefreshContext.Provider>
  );
}

export function useAppRefresh(): AppRefreshValue {
  const ctx = useContext(AppRefreshContext);
  if (!ctx) {
    throw new Error('useAppRefresh must be used inside AppRefreshProvider.');
  }
  return ctx;
}
