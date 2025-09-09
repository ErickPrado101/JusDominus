import { useEffect, useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import DashboardChart from "@/components/DashboardChart"
import { dashboard as dashboardApi, billing as billingApi } from "@/lib/api"
import { 
  Users, 
  Calendar, 
  TrendingUp, 
  MessageCircle, 
  Filter,
  BarChart3,
  Target,
  FileDown,
  Send
} from "lucide-react"

export default function Dashboard() {
  const [periodo, setPeriodo] = useState("semana")
  const [daysReceivables, setDaysReceivables] = useState<7 | 30>(7)
  const [stats, setStats] = useState({
    leads_iniciados: 0,
    consultorias_agendadas: 0,
    taxa_conversao: 0,
    leads_anteriores: 0,
    consultorias_anteriores: 0,
  })
  const [proximos, setProximos] = useState<Array<{ id: string; titulo: string; data_inicio: string; cliente?: string }>>([])
  const [showAll, setShowAll] = useState(false)
  const [recebiveis, setRecebiveis] = useState<{ open: { count: number; total: number }, paid: { count: number; total: number } } | null>(null)

  useEffect(() => {
    const load = async () => {
      try {
        const s = await dashboardApi.stats(periodo)
        setStats(s as any)
      } catch {}
    }
    load()
  }, [periodo])

  useEffect(() => {
    const loadProximos = async () => {
      try {
        const list = await (showAll ? fetch(((import.meta as any).env?.VITE_API_URL || 'http://localhost:3001/api') + '/dashboard/proximos-agendamentos?all=true', { headers: { 'Authorization': `Bearer ${localStorage.getItem('auth_token') || ''}` } }).then(r => r.json()) : dashboardApi.proximosAgendamentos(5))
        setProximos(list as any)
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
        const open = summary.data.find((d: any) => d.status === 'open') || { count: 0, total: 0 }
        const paid = summary.data.find((d: any) => d.status === 'paid') || { count: 0, total: 0 }
        setRecebiveis({ open, paid })
      } catch {
        setRecebiveis({ open: { count: 0, total: 0 }, paid: { count: 0, total: 0 } })
      }
    }
    loadRecebiveis()
  }, [])

  const exportarPDF = () => {
    const base = (import.meta as any).env?.VITE_API_URL || 'http://localhost:3001/api'
    const url = `${base}/dashboard/relatorio.pdf?periodo=${periodo}`
    window.open(url, '_blank')
  }

  const enviarMensagemWhatsApp = async () => {
    await fetch('/api/whatsapp/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ to: '+5500000000000', message: 'Mensagem de teste (simulada)'}),
    })
  }

  const calcularVariacao = (atual: number, anterior: number) => {
    const variacao = ((atual - anterior) / anterior) * 100
    return {
      valor: variacao,
      positiva: variacao > 0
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
              <div className="space-y-3">
                {proximos.map((p) => (
                  <a key={p.id} href={`/#/agenda?date=${encodeURIComponent(new Date(p.data_inicio).toISOString().slice(0,10))}`} className="flex items-center justify-between p-3 bg-accent rounded-lg hover:bg-accent/80">
                    <div className="flex-1">
                      <p className="font-medium text-sm text-foreground line-clamp-1">{p.titulo}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-xs text-muted-foreground">
                        {new Date(p.data_inicio).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })}
                      </p>
                    </div>
                  </a>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}