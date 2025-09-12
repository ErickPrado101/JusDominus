import { useEffect, useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
// Removidos imports de Tabs não utilizados
import DashboardChart from "@/components/DashboardChart"
import { dashboard as dashboardApi, billing as billingApi, crm } from "@/lib/api"
import type { Lead } from "@/types/api"
import { toast } from "@/components/ui/sonner"
import { 
  Users, 
  Calendar, 
  TrendingUp, 
  MessageCircle, 
  Filter,
  BarChart3,
  Target,
  FileDown,
  Send,
  Instagram,
  Globe,
  Phone
} from "lucide-react"

type ProximoAgendamento = { id: string; titulo: string; data_inicio: string; cliente?: string }
type LeadsPorOrigemItem = { plataforma: string; count: number; percentage: number }
type DashboardStatsResp = {
  periodo: string
  leads_iniciados: number
  consultorias_agendadas: number
  agendamentos_hoje: number
  agendamentos_amanha: number
  novos_clientes: number
  taxa_conversao: number
  leads_anteriores: number
  consultorias_anteriores: number
}

export default function Dashboard() {
  const [periodo, setPeriodo] = useState("semana")
  const [daysReceivables, setDaysReceivables] = useState<7 | 30>(7)
  const [stats, setStats] = useState<DashboardStatsResp>({
    periodo: 'semana',
    leads_iniciados: 0,
    consultorias_agendadas: 0,
    agendamentos_hoje: 0,
    agendamentos_amanha: 0,
    novos_clientes: 0,
    taxa_conversao: 0,
    leads_anteriores: 0,
    consultorias_anteriores: 0,
  })
  const [proximos, setProximos] = useState<ProximoAgendamento[]>([])
  const [showAll, setShowAll] = useState(false)
  const [recebiveis, setRecebiveis] = useState<{ open: { count: number; total: number }, paid: { count: number; total: number } } | null>(null)
  const [leadsPorOrigem, setLeadsPorOrigem] = useState<LeadsPorOrigemItem[]>([])
  const [filtroOrigem, setFiltroOrigem] = useState<string>("todos")
  const [leadsFiltrados, setLeadsFiltrados] = useState<Lead[]>([])
  const [financeTotals, setFinanceTotals] = useState<{ income: number; expense: number; balance: number }>({ income: 0, expense: 0, balance: 0 })

  const getApiBase = (): string => {
    try {
      const meta = import.meta as unknown as { env?: { VITE_API_URL?: string } }
      return meta?.env?.VITE_API_URL || 'http://localhost:3001/api'
    } catch {
      return 'http://localhost:3001/api'
    }
  }

  const getLeadsFromResponse = (res: unknown): Lead[] => {
    if (res && typeof res === 'object') {
      const obj = res as { leads?: Lead[]; data?: Lead[] };
      return obj.leads ?? obj.data ?? [];
    }
    return [];
  }

  useEffect(() => {
    const load = async () => {
      try {
        const s = await dashboardApi.stats(periodo) as unknown as DashboardStatsResp
        setStats(s)
      } catch {
        // noop
      }
    }
    load()
  }, [periodo])

  useEffect(() => {
    const loadProximos = async () => {
      try {
        const base = getApiBase()
        if (showAll) {
          const raw = await fetch(`${base}/dashboard/proximos-agendamentos?all=true`, { headers: { 'Authorization': `Bearer ${localStorage.getItem('auth_token') || ''}` } }).then(r => r.json() as Promise<Array<{ id: number | string; titulo: string; data_inicio: string; cliente?: string }>>)
          const list = raw.map(r => ({ id: String(r.id), titulo: r.titulo, data_inicio: r.data_inicio, cliente: r.cliente }))
          setProximos(list)
        } else {
          const raw = await dashboardApi.proximosAgendamentos(5) as Array<{ id: number | string; titulo: string; data_inicio: string; cliente?: string }>
          const list = raw.map(r => ({ id: String(r.id), titulo: r.titulo, data_inicio: r.data_inicio, cliente: r.cliente }))
          setProximos(list)
        }
      } catch {
        setProximos([])
      }
    }
    loadProximos()
    const onAgendaUpdated = () => loadProximos()
    window.addEventListener('agenda:updated', onAgendaUpdated)
    return () => window.removeEventListener('agenda:updated', onAgendaUpdated)
  }, [showAll])

  useEffect(() => {
    const loadRecebiveis = async () => {
      try {
        const summary = await billingApi.getSummary(30)
        const open = (summary.data as Array<{ status: string; count: number; total: number }>).find(d => d.status === 'open') || { count: 0, total: 0 }
        const paid = (summary.data as Array<{ status: string; count: number; total: number }>).find(d => d.status === 'paid') || { count: 0, total: 0 }
        setRecebiveis({ open, paid })
      } catch {
        setRecebiveis({ open: { count: 0, total: 0 }, paid: { count: 0, total: 0 } })
      }
    }
    loadRecebiveis()
  }, [])

  // Carregar receitas/despesas/saldo a partir de transações reais
  useEffect(() => {
    const loadTx = async () => {
      try {
        const base = getApiBase()
        const res = await fetch(`${base}/billing/transactions`, { headers: { 'Authorization': `Bearer ${localStorage.getItem('auth_token') || ''}` } })
        const data = await res.json() as { transactions?: Array<{ type: 'income' | 'expense'; amount: number }> }
        const tx = data.transactions || []
        const income = tx.filter(t => t.type === 'income').reduce((s, t) => s + (Number(t.amount) || 0), 0)
        const expense = tx.filter(t => t.type === 'expense').reduce((s, t) => s + (Number(t.amount) || 0), 0)
        setFinanceTotals({ income, expense, balance: income - expense })
      } catch {
        setFinanceTotals({ income: 0, expense: 0, balance: 0 })
      }
    }
    loadTx()
  }, [])

  useEffect(() => {
    const loadLeadsPorOrigem = async () => {
      try {
        const response = await crm.leads.list({ limit: 1000 })
        const leads: Lead[] = getLeadsFromResponse(response)
        
        // Calcular leads por plataforma
        const plataformas = ['whatsapp', 'instagram', 'site']
        const leadsPorPlataforma = plataformas.map(plataforma => {
          const count = leads.filter((lead: Lead) => lead.plataforma === plataforma).length
          const percentage = leads.length > 0 ? (count / leads.length) * 100 : 0
          return { plataforma, count, percentage }
        })
        
        setLeadsPorOrigem(leadsPorPlataforma)
        setLeadsFiltrados(leads)
      } catch {
        setLeadsPorOrigem([])
        setLeadsFiltrados([])
      }
    }
    loadLeadsPorOrigem()
    const reloadAll = () => { loadLeadsPorOrigem(); }
    window.addEventListener('crm:updated', reloadAll)
    window.addEventListener('clientes:updated', reloadAll)
    return () => {
      window.removeEventListener('crm:updated', reloadAll)
      window.removeEventListener('clientes:updated', reloadAll)
    }
  }, [])

  useEffect(() => {
    const filtrarLeads = async () => {
      try {
        const response = await crm.leads.list({ 
          limit: 1000,
          plataforma: filtroOrigem !== 'todos' ? filtroOrigem : undefined
        })
        setLeadsFiltrados(getLeadsFromResponse(response))
      } catch {
        setLeadsFiltrados([])
      }
    }
    filtrarLeads()
  }, [filtroOrigem])

  const exportarPDF = () => {
    const base = getApiBase()
    const url = `${base}/dashboard/relatorio.pdf?periodo=${periodo}`
    window.open(url, '_blank')
  }

  const enviarMensagemWhatsApp = async () => {
    try {
      const response = await fetch(`${getApiBase()}/whatsapp/send`, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('auth_token') || ''}`
        },
        body: JSON.stringify({ 
          contact_phone: '+5511999999999', 
          message: 'Olá! Esta é uma mensagem de teste do sistema JuriPlus. Como posso ajudá-lo hoje?'
        }),
      })
      
      if (response.ok) {
        toast.success('Mensagem enviada com sucesso!')
      } else {
        throw new Error('Erro ao enviar mensagem')
      }
    } catch {
      toast.error('Erro ao enviar mensagem. Verifique se o WhatsApp está conectado.')
    }
  }

  const calcularVariacao = (atual: number, anterior: number) => {
    const variacao = ((atual - anterior) / anterior) * 100
    return {
      valor: variacao,
      positiva: variacao > 0
    }
  }

  const getPlataformaIcon = (plataforma: string) => {
    switch (plataforma) {
      case "whatsapp": return <MessageCircle className="h-4 w-4" />
      case "instagram": return <Instagram className="h-4 w-4" />
      case "site": return <Globe className="h-4 w-4" />
      default: return <Phone className="h-4 w-4" />
    }
  }

  const getPlataformaColor = (plataforma: string) => {
    switch (plataforma) {
      case "whatsapp": return "text-green-600"
      case "instagram": return "text-pink-600"
      case "site": return "text-blue-600"
      default: return "text-gray-600"
    }
  }

  const variacaoLeads = calcularVariacao(stats.leads_iniciados, stats.leads_anteriores || 1)
  const variacaoConsultorias = calcularVariacao(stats.consultorias_agendadas, stats.consultorias_anteriores || 1)

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-foreground">Dashboard</h1>
          <p className="text-muted-foreground mt-1">
            Visão geral do seu escritório jurídico
          </p>
        </div>
        
        <div className="flex items-center space-x-3">
          <Select value={periodo} onValueChange={setPeriodo}>
            <SelectTrigger className="w-[140px]">
              <Filter className="h-4 w-4 mr-2" />
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="semana">Esta Semana</SelectItem>
              <SelectItem value="mes">Este Mês</SelectItem>
            </SelectContent>
          </Select>
          <Select value={filtroOrigem} onValueChange={setFiltroOrigem}>
            <SelectTrigger className="w-[160px]">
              <Filter className="h-4 w-4 mr-2" />
              <SelectValue placeholder="Filtrar" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="todos">Todas as Origens</SelectItem>
              <SelectItem value="whatsapp">WhatsApp</SelectItem>
              <SelectItem value="instagram">Instagram</SelectItem>
              <SelectItem value="site">Site</SelectItem>
            </SelectContent>
          </Select>
          <Button variant="outline" onClick={exportarPDF}>
            <FileDown className="h-4 w-4 mr-2" />
            Exportar PDF
          </Button>
          <Button variant="default" onClick={enviarMensagemWhatsApp}>
            <Send className="h-4 w-4 mr-2" />
            WhatsApp (Simular)
          </Button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 lg:gap-6">
        {/* Leads Iniciados */}
        <Card className="bg-gradient-card shadow-card hover:shadow-elevated transition-shadow">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Leads Iniciados
            </CardTitle>
            <MessageCircle className="h-5 w-5 text-info" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-foreground">
              {stats.leads_iniciados}
            </div>
            <div className="flex items-center space-x-2 mt-1">
              <Badge 
                variant={variacaoLeads.positiva ? "default" : "destructive"}
                className="text-xs"
              >
                <TrendingUp className="h-3 w-3 mr-1" />
                {variacaoLeads.positiva ? "+" : ""}{isFinite(variacaoLeads.valor) ? variacaoLeads.valor.toFixed(1) : "0.0"}%
              </Badge>
              <p className="text-xs text-muted-foreground">
                vs. {periodo === "semana" ? "semana anterior" : "mês anterior"}
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Consultorias Agendadas */}
        <Card className="bg-gradient-card shadow-card hover:shadow-elevated transition-shadow">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Consultorias Agendadas
            </CardTitle>
            <Calendar className="h-5 w-5 text-success" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-foreground">
              {stats.consultorias_agendadas}
            </div>
            <div className="flex items-center space-x-2 mt-1">
              <Badge 
                variant={variacaoConsultorias.positiva ? "default" : "destructive"}
                className="text-xs"
              >
                <TrendingUp className="h-3 w-3 mr-1" />
                {variacaoConsultorias.positiva ? "+" : ""}{isFinite(variacaoConsultorias.valor) ? variacaoConsultorias.valor.toFixed(1) : "0.0"}%
              </Badge>
              <p className="text-xs text-muted-foreground">
                vs. {periodo === "semana" ? "semana anterior" : "mês anterior"}
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Taxa de Conversão */}
        <Card className="bg-gradient-card shadow-card hover:shadow-elevated transition-shadow">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Taxa de Conversão
            </CardTitle>
            <Target className="h-5 w-5 text-warning" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-foreground">
              {stats.taxa_conversao}%
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              De leads para consultorias
            </p>
          </CardContent>
        </Card>

        {/* Próximas Consultorias */}
        <Card className="bg-gradient-card shadow-card hover:shadow-elevated transition-shadow">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Próximas Consultorias
            </CardTitle>
            <Users className="h-5 w-5 text-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-foreground">
              {proximos.length}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              Hoje e amanhã
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 lg:gap-6">
        {/* Gráfico de Performance */}
        <Card className="bg-gradient-card shadow-card">
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <BarChart3 className="h-5 w-5 text-primary" />
              <span>Performance de Leads</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <DashboardChart periodo={periodo as 'semana' | 'mes'} />
          </CardContent>
        </Card>

        {/* Resumo Financeiro (Receitas/Despesas/Saldo) */}
        <Card className="bg-gradient-card shadow-card">
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <BarChart3 className="h-5 w-5 text-primary" />
              <span>Fluxo Financeiro</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Card>
                <CardContent className="p-4">
                  <p className="text-sm text-muted-foreground">Receitas</p>
                  <p className="text-2xl font-bold text-green-600">R$ {financeTotals.income.toFixed(2)}</p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-4">
                  <p className="text-sm text-muted-foreground">Despesas</p>
                  <p className="text-2xl font-bold text-red-600">R$ {financeTotals.expense.toFixed(2)}</p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-4">
                  <p className="text-sm text-muted-foreground">Saldo</p>
                  <p className={`text-2xl font-bold ${financeTotals.balance >= 0 ? 'text-green-600' : 'text-red-600'}`}>R$ {financeTotals.balance.toFixed(2)}</p>
                </CardContent>
              </Card>
            </div>
          </CardContent>
        </Card>

        {/* Leads por Origem */}
        <Card className="bg-gradient-card shadow-card">
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <BarChart3 className="h-5 w-5 text-primary" />
              <span>Leads por Origem</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {leadsPorOrigem.map((item) => (
                <div key={item.plataforma} className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <div className={getPlataformaColor(item.plataforma)}>
                      {getPlataformaIcon(item.plataforma)}
                    </div>
                    <span className="text-sm font-medium capitalize">{item.plataforma}</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <span className="text-sm text-muted-foreground">{item.count} leads</span>
                    <Badge variant="secondary">{item.percentage.toFixed(1)}%</Badge>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Recebíveis (dados reais de billing) */}
        <Card className="bg-gradient-card shadow-card">
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <BarChart3 className="h-5 w-5 text-primary" />
              <span>Recebíveis (Últimos {daysReceivables} dias)</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-end mb-2">
              <div className="flex gap-2">
                <Button variant={daysReceivables === 7 ? 'default' : 'outline'} size="sm" onClick={() => setDaysReceivables(7)}>7d</Button>
                <Button variant={daysReceivables === 30 ? 'default' : 'outline'} size="sm" onClick={() => setDaysReceivables(30)}>30d</Button>
              </div>
            </div>
            {recebiveis ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Card>
                  <CardContent className="p-4">
                    <p className="text-sm text-muted-foreground">Em aberto</p>
                    <p className="text-2xl font-bold text-foreground">R$ {recebiveis.open.total.toFixed(2)}</p>
                    <p className="text-xs text-muted-foreground">{recebiveis.open.count} faturas</p>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="p-4">
                    <p className="text-sm text-muted-foreground">Pagas</p>
                    <p className="text-2xl font-bold text-foreground">R$ {recebiveis.paid.total.toFixed(2)}</p>
                    <p className="text-xs text-muted-foreground">{recebiveis.paid.count} faturas</p>
                  </CardContent>
                </Card>
              </div>
            ) : (
              <div className="h-24 flex items-center justify-center text-muted-foreground">
                <p>Carregando recebíveis...</p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Próximos Agendamentos (dados reais) */}
        <Card className="bg-gradient-card shadow-card">
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <Calendar className="h-5 w-5 text-primary" />
              <span>Próximos Agendamentos</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex justify-end mb-2">
              <Button variant="outline" size="sm" onClick={() => setShowAll(v => !v)}>
                {showAll ? 'Mostrar futuros' : 'Mostrar todos'}
              </Button>
            </div>
            {proximos.length === 0 ? (
              <div className="text-center py-8">
                <Calendar className="h-12 w-12 text-muted-foreground mx-auto mb-2" />
                <p className="text-muted-foreground">Nenhum agendamento encontrado</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-2">
                {proximos.map((p) => (
                  <div key={p.id} className="flex items-center justify-between p-3 bg-accent rounded-lg">
                    <div className="flex-1">
                      <p className="font-medium text-sm text-foreground line-clamp-1">{p.titulo}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-xs text-muted-foreground">
                        {new Date(p.data_inicio).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Leads Filtrados */}
      <Card className="bg-gradient-card shadow-card">
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <Users className="h-5 w-5 text-primary" />
            <span>Leads {filtroOrigem !== 'todos' ? `- ${filtroOrigem.charAt(0).toUpperCase() + filtroOrigem.slice(1)}` : ''}</span>
            <Badge variant="secondary">{leadsFiltrados.length} leads</Badge>
          </CardTitle>
        </CardHeader>
        <CardContent>
          {leadsFiltrados.length === 0 ? (
            <div className="text-center py-8">
              <Users className="h-12 w-12 text-muted-foreground mx-auto mb-2" />
              <p className="text-muted-foreground">Nenhum lead encontrado</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {leadsFiltrados.slice(0, 6).map((lead: Lead) => (
                <div key={lead.id} className="p-4 border rounded-lg hover:shadow-md transition-shadow">
                  <div className="flex items-start justify-between mb-2">
                    <h4 className="font-medium text-sm text-foreground line-clamp-1">{lead.nome}</h4>
                    <div className={getPlataformaColor(lead.plataforma)}>
                      {getPlataformaIcon(lead.plataforma)}
                    </div>
                  </div>
                  <p className="text-xs text-muted-foreground mb-2">{lead.assunto}</p>
                  <div className="flex items-center justify-between">
                    <Badge variant="outline" className="text-xs">
                      {lead.status}
                    </Badge>
                    <span className="text-xs text-muted-foreground">
                      {new Date(lead.data_entrada).toLocaleDateString('pt-BR')}
                    </span>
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