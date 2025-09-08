import { createContext, useContext, useMemo, ReactNode } from "react";

type Settings = {
  integracaoChatwoot: boolean;
};

type SettingsContextType = {
  settings: Settings;
};

const SettingsContext = createContext<SettingsContextType | undefined>(undefined);

export function SettingsProvider({ children }: { children: ReactNode }) {
  const settings = useMemo<Settings>(() => ({ integracaoChatwoot: false }), []);

  const value = useMemo<SettingsContextType>(() => ({ settings }), [settings]);

  return (
    <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>
  );
}

export function useSettings() {
  const ctx = useContext(SettingsContext);
  if (!ctx) throw new Error("useSettings deve ser usado dentro de SettingsProvider");
  return ctx;
}


