import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import WhatsAppEvolutionChat from "@/components/WhatsAppEvolutionChat"
import { 
  Calendar, 
  Clock, 
  User, 
  Phone, 
  MessageCircle,
  Send,
  RefreshCw,
  CheckCircle,
  XCircle,
  Bot,
  Settings
} from "lucide-react"
import { agenda, whatsapp } from "@/lib/api"
import { toast } from "@/components/ui/sonner"

interface AgendamentoN8n {
  id: string
  titulo: string
  data_inicio: string
  data_fim: string
  cliente_nome?: string
  cliente_telefone?: string
  status: string
}

export default function Atendimentos() {
  const [agendamentos, setAgendamentos] = useState<AgendamentoN8n[]>([])
  const [loading, setLoading] = useState(false)
  const [whatsappStatus, setWhatsappStatus] = useState<{ connected: boolean; last_sync?: string; webhook_url?: string } | null>(null)
  const [config, setConfig] = useState<{ webhook_url: string; api_key?: string } | null>(null)
  const [formData, setFormData] = useState({
    action: 'agendar' as 'agendar' | 'reagendar' | 'cancelar',
    agendamento_id: '',
    titulo: '',
    descricao: '',
    data_inicio: '',
    data_fim: '',
    tipo: 'consultoria',
    cliente_id: '',
    advogado_id: '',
    local: '',
    observacoes: '',
    status: 'agendado'
  })

  const loadAgendamentos = async () => {
    try {
      setLoading(true)
      const response = await agenda.list()
      setAgendamentos((response as any[]).map((a: any) => ({
        id: String(a.id),
        titulo: a.titulo || a.assunto || 'Assunto',
        data_inicio: a.data_inicio,
        data_fim: a.data_fim,
        cliente_nome: a.cliente?.nome,
        cliente_telefone: a.cliente?.telefone,
        status: a.status || 'agendado'
      })))
    } catch (error) {
      toast.error('Erro ao carregar agendamentos')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadAgendamentos()
    loadWhatsAppStatus()
    loadConfig()
  }, [])

  const loadWhatsAppStatus = async () => {
    try {
      const status = await whatsapp.getStatus()
      setWhatsappStatus(status)
    } catch (error) {
      console.error('Erro ao carregar status do WhatsApp:', error)
    }
  }

  const loadConfig = async () => {
    try {
      const base = (import.meta as unknown as { env?: { VITE_API_URL?: string } })?.env?.VITE_API_URL || 'http://localhost:3001/api'
      const res = await fetch(base + '/whatsapp/config', { headers: { 'Authorization': `Bearer ${localStorage.getItem('auth_token') || ''}` } })
      const data = await res.json()
      if (data?.webhook_url) setConfig({ webhook_url: data.webhook_url, api_key: data.api_key })
    } catch {}
  }

  const handleN8nAction = async () => {
    try {
      setLoading(true)
      const response = await agenda.n8nWebhook(formData)
      toast.success(response.message)
      
      // Limpar formulário
      setFormData({
        action: 'agendar',
        agendamento_id: '',
        titulo: '',
        descricao: '',
        data_inicio: '',
        data_fim: '',
        tipo: 'consultoria',
        cliente_id: '',
        advogado_id: '',
        local: '',
        observacoes: '',
        status: 'agendado'
      })
      
      // Recarregar agendamentos
      await loadAgendamentos()
    } catch (error) {
      toast.error('Erro ao executar ação via n8n')
    } finally {
      setLoading(false)
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'agendado': return 'bg-blue-100 text-blue-800'
      case 'confirmado': return 'bg-green-100 text-green-800'
      case 'concluido': return 'bg-gray-100 text-gray-800'
      case 'cancelado': return 'bg-red-100 text-red-800'
      default: return 'bg-gray-100 text-gray-800'
    }
  }

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-foreground">Atendimentos</h1>
        <p className="text-muted-foreground mt-1">
          Chat integrado com WhatsApp Web e automação via n8n
        </p>
      </div>

      <Tabs defaultValue="whatsapp" className="space-y-4">
        <TabsList>
          <TabsTrigger value="whatsapp">WhatsApp Chat</TabsTrigger>
          <TabsTrigger value="chatwoot">Chatwoot</TabsTrigger>
          <TabsTrigger value="n8n">Controle n8n</TabsTrigger>
        </TabsList>

        <TabsContent value="whatsapp" className="space-y-4">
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
        </TabsContent>

        <TabsContent value="chatwoot" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <MessageCircle className="h-5 w-5 text-primary" />
                <span>Chatwoot Dashboard</span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex justify-end">
                  <a
                    href="https://n8n-chatwoot.lenvwt.easypanel.host/app/accounts/1/dashboard"
                    target="_blank"
                    rel="noreferrer"
                  >
                    <Button variant="outline" size="sm">
                      Abrir em nova aba
                    </Button>
                  </a>
                </div>
                
                <div className="rounded-md border bg-background overflow-hidden h-96">
                  <iframe
                    title="Chatwoot Dashboard"
                    src="https://n8n-chatwoot.lenvwt.easypanel.host/app/accounts/1/dashboard"
                    className="w-full h-full"
                    loading="lazy"
                    allow="clipboard-read; clipboard-write; geolocation; microphone; camera; display-capture"
                    referrerPolicy="no-referrer-when-downgrade"
                  />
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="n8n" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <Bot className="h-5 w-5 text-primary" />
                <span>Controle n8n</span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div>
                  <Label htmlFor="action">Ação</Label>
                  <Select 
                    value={formData.action} 
                    onValueChange={(value: 'agendar' | 'reagendar' | 'cancelar') => 
                      setFormData({...formData, action: value})
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="agendar">Agendar</SelectItem>
                      <SelectItem value="reagendar">Reagendar</SelectItem>
                      <SelectItem value="cancelar">Cancelar</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {formData.action === 'reagendar' && (
                  <div>
                    <Label htmlFor="agendamento_id">ID do Agendamento</Label>
                    <Input
                      id="agendamento_id"
                      value={formData.agendamento_id}
                      onChange={(e) => setFormData({...formData, agendamento_id: e.target.value})}
                      placeholder="ID do agendamento a reagendar"
                    />
                  </div>
                )}

                {formData.action !== 'cancelar' && (
                  <>
                    <div>
                      <Label htmlFor="titulo">Título</Label>
                      <Input
                        id="titulo"
                        value={formData.titulo}
                        onChange={(e) => setFormData({...formData, titulo: e.target.value})}
                        placeholder="Título do agendamento"
                      />
                    </div>

                    <div>
                      <Label htmlFor="data_inicio">Data/Hora Início</Label>
                      <Input
                        id="data_inicio"
                        type="datetime-local"
                        value={formData.data_inicio}
                        onChange={(e) => setFormData({...formData, data_inicio: e.target.value})}
                      />
                    </div>

                    <div>
                      <Label htmlFor="data_fim">Data/Hora Fim</Label>
                      <Input
                        id="data_fim"
                        type="datetime-local"
                        value={formData.data_fim}
                        onChange={(e) => setFormData({...formData, data_fim: e.target.value})}
                      />
                    </div>

                    <div>
                      <Label htmlFor="observacoes">Observações</Label>
                      <Textarea
                        id="observacoes"
                        value={formData.observacoes}
                        onChange={(e) => setFormData({...formData, observacoes: e.target.value})}
                        placeholder="Observações adicionais"
                      />
                    </div>
                  </>
                )}

                <Button 
                  onClick={handleN8nAction} 
                  disabled={loading}
                  className="w-full"
                >
                  {loading ? (
                    <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                  ) : (
                    <Send className="h-4 w-4 mr-2" />
                  )}
                  {formData.action === 'agendar' ? 'Agendar' : 
                   formData.action === 'reagendar' ? 'Reagendar' : 'Cancelar'}
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Lista de Agendamentos */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <span>Agendamentos Recentes</span>
            <Button variant="outline" size="sm" onClick={loadAgendamentos}>
              <RefreshCw className="h-4 w-4 mr-2" />
              Atualizar
            </Button>
          </CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="text-center py-8">
              <RefreshCw className="h-8 w-8 animate-spin mx-auto mb-2" />
              <p className="text-muted-foreground">Carregando agendamentos...</p>
            </div>
          ) : agendamentos.length === 0 ? (
            <div className="text-center py-8">
              <Calendar className="h-12 w-12 text-muted-foreground mx-auto mb-2" />
              <p className="text-muted-foreground">Nenhum agendamento encontrado</p>
            </div>
          ) : (
            <div className="space-y-3">
              {agendamentos.slice(0, 5).map((agendamento) => (
                <div key={agendamento.id} className="flex items-center justify-between p-3 border rounded-lg">
                  <div className="flex-1">
                    <div className="flex items-center space-x-2 mb-1">
                      <h4 className="font-medium">{agendamento.titulo}</h4>
                      <Badge className={getStatusColor(agendamento.status)}>
                        {agendamento.status}
                      </Badge>
                    </div>
                    <div className="flex items-center space-x-4 text-sm text-muted-foreground">
                      <div className="flex items-center space-x-1">
                        <Calendar className="h-3 w-3" />
                        <span>{new Date(agendamento.data_inicio).toLocaleDateString('pt-BR')}</span>
                      </div>
                      <div className="flex items-center space-x-1">
                        <Clock className="h-3 w-3" />
                        <span>{new Date(agendamento.data_inicio).toLocaleTimeString('pt-BR')}</span>
                      </div>
                      {agendamento.cliente_nome && (
                        <div className="flex items-center space-x-1">
                          <User className="h-3 w-3" />
                          <span>{agendamento.cliente_nome}</span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}