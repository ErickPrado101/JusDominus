import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import WhatsAppEvolutionChat from "@/components/WhatsAppEvolutionChat"
import { MessageCircle } from "lucide-react"
import { whatsapp } from "@/lib/api"

export default function Atendimentos() {
  const [whatsappStatus, setWhatsappStatus] = useState<{ connected: boolean; last_sync?: string; webhook_url?: string } | null>(null)
  const [config, setConfig] = useState<{ webhook_url: string; api_key?: string } | null>(null)

  const loadWhatsAppStatus = async () => {
    try {
      const status = await whatsapp.getStatus()
      setWhatsappStatus(status)
    } catch {
      // falha silenciosa
    }
  }

  const loadConfig = async () => {
    try {
      const base = (import.meta as unknown as { env?: { VITE_API_URL?: string } })?.env?.VITE_API_URL || 'http://localhost:3001/api'
      const res = await fetch(base + '/whatsapp/config', { headers: { 'Authorization': `Bearer ${localStorage.getItem('auth_token') || ''}` } })
      const data = await res.json()
      if (data?.webhook_url) setConfig({ webhook_url: data.webhook_url, api_key: data.api_key })
    } catch {
      // falha silenciosa
    }
  }

  useEffect(() => {
    loadWhatsAppStatus()
    loadConfig()
  }, [])

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-foreground">Atendimentos</h1>
        <p className="text-muted-foreground mt-1">
          Chat integrado com WhatsApp Web
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <MessageCircle className="h-5 w-5 text-primary" />
            <span>WhatsApp Web Integrado</span>
            {whatsappStatus && (
              <Badge variant={whatsappStatus.connected ? "default" : "destructive"}>
                {whatsappStatus.connected ? 'Conectado' : 'Desconectado'}
              </Badge>
            )}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="mb-3 text-sm text-muted-foreground">
            {config?.webhook_url ? (
              <span>Webhook configurado: {config.webhook_url}</span>
            ) : (
              <span>Configure o webhook e API key no n8n. Esta tela já usa os endpoints reais do WhatsApp.</span>
            )}
          </div>
          <WhatsAppEvolutionChat />
        </CardContent>
      </Card>

      {/* Lista de Agendamentos removida por solicitação */}
    </div>
  )
}