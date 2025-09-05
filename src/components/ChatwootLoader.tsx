import { useEffect } from 'react'
import { useSettings } from '@/contexts/SettingsContext'

export default function ChatwootLoader() {
  const { settings } = useSettings()

  useEffect(() => {
    if (!settings.integracaoChatwoot) return
    // Configurar seu Chatwoot aqui (replace with your script and token)
    if ((window as any).chatwootSDK) return
    const s = document.createElement('script')
    s.defer = true
    const base = settings.chatwootBaseUrl || 'https://app.chatwoot.com'
    s.src = `${base}/packs/js/sdk.js`
    s.onload = () => {
      ;(window as any).chatwootSDK?.run({
        websiteToken: settings.chatwootToken || 'SEU_WEBSITE_TOKEN',
        baseUrl: base
      })
    }
    document.body.appendChild(s)
  }, [settings.integracaoChatwoot, settings.chatwootToken, settings.chatwootBaseUrl])

  return null
}


