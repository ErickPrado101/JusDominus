import { createContext, useContext, useEffect, useState, ReactNode, useCallback } from 'react'
import { configuracoes } from '@/lib/api'

type Settings = {
  integracaoChatwoot: boolean
  integracaoWhatsApp: boolean
  chatwootToken?: string
  chatwootBaseUrl?: string
}

type SettingsContextType = {
  settings: Settings
  loading: boolean
  refresh: () => Promise<void>
  update: (partial: Partial<Settings>) => Promise<void>
}

const SettingsContext = createContext<SettingsContextType | undefined>(undefined)

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<Settings>({ integracaoChatwoot: false, integracaoWhatsApp: false })
  const [loading, setLoading] = useState(true)

  const refresh = useCallback(async () => {
    try {
      setLoading(true)
      const cfg = await configuracoes.get()
      setSettings({
        integracaoChatwoot: Boolean((cfg as any).integracaoChatwoot ?? false),
        integracaoWhatsApp: Boolean((cfg as any).integracaoWhatsApp ?? false),
        chatwootToken: (cfg as any).chatwootToken,
        chatwootBaseUrl: (cfg as any).chatwootBaseUrl,
      })
    } catch {
      // fallback to localStorage
      const local = localStorage.getItem('settings')
      if (local) setSettings(JSON.parse(local))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    refresh()
  }, [refresh])

  const update = async (partial: Partial<Settings>) => {
    const next = { ...settings, ...partial }
    setSettings(next)
    localStorage.setItem('settings', JSON.stringify(next))
    try {
      await configuracoes.update({
        integracaoChatwoot: next.integracaoChatwoot,
        integracaoWhatsApp: next.integracaoWhatsApp,
        chatwootToken: next.chatwootToken,
        chatwootBaseUrl: next.chatwootBaseUrl,
      } as any)
    } catch {
      // ignore
    }
  }

  return (
    <SettingsContext.Provider value={{ settings, loading, refresh, update }}>
      {children}
    </SettingsContext.Provider>
  )
}

export function useSettings() {
  const ctx = useContext(SettingsContext)
  if (!ctx) throw new Error('useSettings deve ser usado dentro de SettingsProvider')
  return ctx
}


