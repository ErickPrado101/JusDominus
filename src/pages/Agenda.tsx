import { useEffect, useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Calendar } from "@/components/ui/calendar"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { 
  Calendar as CalendarIcon, 
  Clock, 
  Phone,
  Video,
  MapPin,
  Plus,
  Filter
} from "lucide-react"
import { toast } from "@/components/ui/sonner"
import { agenda as agendaApi } from "@/lib/api"
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog"

interface Agendamento {
  id: string
  cliente: string
  telefone: string
  assunto: string
  data: string
  horario: string
  plataforma: "presencial" | "online" | "telefone"
  status: "agendado" | "confirmado" | "concluido" | "cancelado"
  observacoes?: string
}

// Removido: dados mockados. A lista inicial virá da API.

const getPlataformaIcon = (plataforma: string) => {
  switch (plataforma) {
    case "presencial": return <MapPin className="h-4 w-4" />
    case "online": return <Video className="h-4 w-4" />
    case "telefone": return <Phone className="h-4 w-4" />
    default: return <CalendarIcon className="h-4 w-4" />
  }
}

const getStatusColor = (status: string): "default" | "secondary" | "destructive" | "outline" => {
  switch (status) {
    case "agendado": return "secondary"
    case "confirmado": return "default"
    case "concluido": return "default"
    case "cancelado": return "destructive"
    default: return "outline"
  }
}

export default function Agenda() {
  const [selectedDate, setSelectedDate] = useState<Date>(new Date())
  const [viewMode, setViewMode] = useState<"mes" | "semana">("mes")
  const [statusFilter, setStatusFilter] = useState<string>("todos")
  const [formOpen, setFormOpen] = useState(false)
  const [form, setForm] = useState<Agendamento>({
    id: '', cliente: '', telefone: '', assunto: '', data: new Date().toISOString().split('T')[0], horario: '09:00', plataforma: 'presencial', status: 'agendado', observacoes: ''
  })

  const [items, setItems] = useState<Agendamento[]>([])
  const [loading, setLoading] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editForm, setEditForm] = useState<Agendamento | null>(null)
  const [deleting, setDeleting] = useState<Agendamento | null>(null)

  // Helpers para tratar datas em horário local
  const toLocalDateString = (d: Date) => {
    const y = d.getFullYear()
    const m = String(d.getMonth() + 1).padStart(2, '0')
    const da = String(d.getDate()).padStart(2, '0')
    return `${y}-${m}-${da}`
  }

  const toLocalTimeString = (d: Date) => {
    const h = String(d.getHours()).padStart(2, '0')
    const mi = String(d.getMinutes()).padStart(2, '0')
    return `${h}:${mi}`
  }

  const parseLocalDateTime = (dateStr: string, timeStr: string) => {
    const [y, m, d] = dateStr.split('-').map(Number)
    const [hh, mm] = timeStr.split(':').map(Number)
    return new Date(y, m - 1, d, hh, mm, 0, 0)
  }

  useEffect(() => {
    // Ler ?date=YYYY-MM-DD da URL (hash router)
    try {
      const hash = window.location.hash || ''
      const qIndex = hash.indexOf('?')
      if (qIndex >= 0) {
        const qs = new URLSearchParams(hash.slice(qIndex + 1))
        const d = qs.get('date')
        if (d) {
          const [y, m, da] = d.split('-').map(Number)
          const dt = new Date(y, (m || 1) - 1, da || 1)
          if (!isNaN(dt.getTime())) setSelectedDate(dt)
        }
      }
    } catch { /* noop */ }

    const load = async () => {
      try {
        setLoading(true)
        const res = await agendaApi.list() as any
        const data = (res?.agendamentos || res) as any[]
        const mapped: Agendamento[] = data.map((a: any) => {
          const start = new Date(a.data_inicio)
          return {
            id: String(a.id),
            cliente: a.cliente?.nome || 'Cliente',
            telefone: a.cliente?.telefone || '',
            assunto: a.titulo || a.assunto || 'Assunto',
            data: toLocalDateString(start),
            horario: toLocalTimeString(start),
            plataforma: 'presencial',
            status: a.status || 'pendente',
            observacoes: a.observacoes || ''
          }
        })
        setItems(mapped)
      } catch {
        setItems([])
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [])

  const filteredAgendamentos = items.filter(agendamento => {
    if (statusFilter !== "todos" && agendamento.status !== statusFilter) {
      return false
    }
    return true
  })

  const agendamentosHoje = filteredAgendamentos.filter(
    agendamento => agendamento.data === toLocalDateString(new Date())
  )

  // Mostrar TODOS os agendamentos (passados e futuros), ordenados por data+hora
  const agendamentosOrdenados = filteredAgendamentos
    .slice()
    .sort((a, b) => parseLocalDateTime(a.data, a.horario).getTime() - parseLocalDateTime(b.data, b.horario).getTime())

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Agenda</h1>
          <p className="text-muted-foreground mt-1">
            Gerencie suas consultorias e compromissos
          </p>
        </div>
        
        <div className="flex items-center space-x-3">
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-[140px]">
              <Filter className="h-4 w-4 mr-2" />
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="todos">Todos</SelectItem>
              <SelectItem value="agendado">Agendados</SelectItem>
              <SelectItem value="confirmado">Confirmados</SelectItem>
              <SelectItem value="concluido">Concluídos</SelectItem>
              <SelectItem value="cancelado">Cancelados</SelectItem>
            </SelectContent>
          </Select>
          
          <Button className="bg-gradient-primary" onClick={() => { setFormOpen(true); setForm({ id: '', cliente: '', telefone: '', assunto: '', data: new Date().toISOString().split('T')[0], horario: '09:00', plataforma: 'presencial', status: 'agendado', observacoes: '' }) }}>
            <Plus className="h-4 w-4 mr-2" />
            Nova Consultoria
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Calendário */}
        <Card className="lg:col-span-1 bg-gradient-card shadow-card">
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <CalendarIcon className="h-5 w-5 text-primary" />
              <span>Calendário</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Calendar
              mode="single"
              selected={selectedDate}
              onSelect={(date) => date && setSelectedDate(date)}
              className="rounded-md border-0"
              modifiers={{
                hasEvents: filteredAgendamentos.map(a => new Date(a.data + 'T' + a.horario + ':00')),
              }}
              modifiersClassNames={{
                hasEvents: "bg-primary/20 hover:bg-primary/30",
              }}
            />
            
            <div className="mt-4 space-y-2">
              <h4 className="font-medium text-sm text-foreground">{selectedDate.toLocaleDateString('pt-BR')}</h4>
              {filteredAgendamentos.filter(a => a.data === toLocalDateString(selectedDate)).length > 0 ? (
                filteredAgendamentos.filter(a => a.data === toLocalDateString(selectedDate)).map((agendamento) => (
                  <div key={agendamento.id} className="flex items-center space-x-2 text-xs">
                    <Clock className="h-3 w-3 text-muted-foreground" />
                    <span className="text-foreground">{agendamento.horario}</span>
                    <span className="text-muted-foreground truncate">
                      {agendamento.cliente}
                    </span>
                  </div>
                ))
              ) : (
                <p className="text-xs text-muted-foreground">Nenhum agendamento para a data</p>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Lista de Agendamentos (todos) */}
        <Card className="lg:col-span-2 bg-gradient-card shadow-card">
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              <span>Agendamentos</span>
              <Select value={viewMode} onValueChange={(value: "mes" | "semana") => setViewMode(value)}>
                <SelectTrigger className="w-[120px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="semana">Esta Semana</SelectItem>
                  <SelectItem value="mes">Este Mês</SelectItem>
                </SelectContent>
              </Select>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {formOpen && (
                <Card className="p-4">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    <input className="border rounded px-2 py-1 text-sm" placeholder="Cliente" value={form.cliente} onChange={e => setForm({ ...form, cliente: e.target.value })} />
                    <input className="border rounded px-2 py-1 text-sm" placeholder="Telefone" value={form.telefone} onChange={e => setForm({ ...form, telefone: e.target.value })} />
                    <input className="border rounded px-2 py-1 text-sm" placeholder="Assunto" value={form.assunto} onChange={e => setForm({ ...form, assunto: e.target.value })} />
                    <input className="border rounded px-2 py-1 text-sm" type="date" value={form.data} onChange={e => setForm({ ...form, data: e.target.value })} />
                    <input className="border rounded px-2 py-1 text-sm" type="time" value={form.horario} onChange={e => setForm({ ...form, horario: e.target.value })} />
                    <select className="border rounded px-2 py-1 text-sm" value={form.plataforma} onChange={e => setForm({ ...form, plataforma: e.target.value as any })}>
                      <option value="presencial">Presencial</option>
                      <option value="online">Online</option>
                      <option value="telefone">Telefone</option>
                    </select>
                  </div>
                  <div className="flex justify-end gap-2 mt-3">
                    <Button variant="outline" size="sm" onClick={() => setFormOpen(false)}>Cancelar</Button>
                    <Button size="sm" className="bg-gradient-primary" onClick={async () => {
                      try {
                        const start = parseLocalDateTime(form.data, form.horario)
                        const end = new Date(start.getTime() + 60 * 60 * 1000)
                        const payload = {
                          titulo: form.assunto,
                          descricao: form.observacoes,
                          data_inicio: start.toISOString(),
                          data_fim: end.toISOString(),
                          tipo: 'consultoria',
                          local: '',
                          observacoes: form.observacoes,
                          status: 'agendado',
                        }
                        await agendaApi.create(payload as any)
                        toast.success('Agendamento criado')
                        setFormOpen(false)
                        // reload
                        const res = await agendaApi.list() as any
                        const data = (res?.agendamentos || res) as any[]
                        const mapped: Agendamento[] = data.map((a: any) => {
                          const start2 = new Date(a.data_inicio)
                          return {
                            id: String(a.id),
                            cliente: a.cliente?.nome || 'Cliente',
                            telefone: a.cliente?.telefone || '',
                            assunto: a.titulo || a.assunto || 'Assunto',
                            data: toLocalDateString(start2),
                            horario: toLocalTimeString(start2),
                            plataforma: 'presencial',
                            status: a.status || 'agendado',
                            observacoes: a.observacoes || ''
                          }
                        })
                        setItems(mapped)
                        // Notificar outras telas (ex: Dashboard) para recarregar próximos agendamentos
                        window.dispatchEvent(new CustomEvent('agenda:updated'))
                      } catch {
                        toast.error('Falha ao criar agendamento')
                      }
                    }}>Salvar</Button>
                  </div>
                </Card>
              )}
              {agendamentosOrdenados.map((agendamento) => (
                <Card key={agendamento.id} className="p-4 hover:shadow-card transition-shadow">
                  <div className="flex items-start justify-between">
                    <div className="flex-1 space-y-2">
                      {editingId === agendamento.id && editForm ? (
                        <div className="space-y-3">
                          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                            <input className="border rounded px-2 py-1 text-sm" placeholder="Assunto" value={editForm.assunto} onChange={e => setEditForm({ ...editForm, assunto: e.target.value })} />
                            <input className="border rounded px-2 py-1 text-sm" type="date" value={editForm.data} onChange={e => setEditForm({ ...editForm, data: e.target.value })} />
                            <input className="border rounded px-2 py-1 text-sm" type="time" value={editForm.horario} onChange={e => setEditForm({ ...editForm, horario: e.target.value })} />
                          </div>
                          <div className="flex gap-2">
                            <Button variant="outline" size="sm" onClick={() => { setEditingId(null); setEditForm(null) }}>Cancelar</Button>
                            <Button size="sm" className="bg-gradient-primary" onClick={async () => {
                              if (!editForm) return
                              try {
                                const start = parseLocalDateTime(editForm.data, editForm.horario)
                                const end = new Date(start.getTime() + 60 * 60 * 1000)
                                const payload = {
                                  titulo: editForm.assunto,
                                  descricao: editForm.observacoes,
                                  data_inicio: start.toISOString(),
                                  data_fim: end.toISOString(),
                                  tipo: 'consultoria',
                                  local: '',
                                  observacoes: editForm.observacoes,
                                  status: 'agendado',
                                }
                                await agendaApi.update(editForm.id, payload as any)
                                toast.success('Agendamento atualizado')
                                setEditingId(null)
                                setEditForm(null)
                                // reload
                                const res = await agendaApi.list() as any
                                const data = (res?.agendamentos || res) as any[]
                                const mapped: Agendamento[] = data.map((a: any) => {
                                  const start2 = new Date(a.data_inicio)
                                  return {
                                    id: String(a.id),
                                    cliente: a.cliente?.nome || 'Cliente',
                                    telefone: a.cliente?.telefone || '',
                                    assunto: a.titulo || a.assunto || 'Assunto',
                                    data: toLocalDateString(start2),
                                    horario: toLocalTimeString(start2),
                                    plataforma: 'presencial',
                                    status: a.status || 'agendado',
                                    observacoes: a.observacoes || ''
                                  }
                                })
                                setItems(mapped)
                                window.dispatchEvent(new CustomEvent('agenda:updated'))
                              } catch {
                                toast.error('Falha ao atualizar agendamento')
                              }
                            }}>Salvar</Button>
                          </div>
                        </div>
                      ) : (
                        <>
                          <div className="flex items-center space-x-3">
                            <h4 className="font-medium text-foreground">{agendamento.cliente}</h4>
                            <Badge variant={getStatusColor(agendamento.status)}>
                              {agendamento.status}
                            </Badge>
                          </div>
                          <p className="text-sm text-muted-foreground">{agendamento.assunto}</p>
                          <div className="flex items-center space-x-4 text-xs text-muted-foreground">
                            <div className="flex items-center space-x-1">
                              <CalendarIcon className="h-3 w-3" />
                              <span>{new Date(agendamento.data).toLocaleDateString('pt-BR')}</span>
                            </div>
                            <div className="flex items-center space-x-1">
                              <Clock className="h-3 w-3" />
                              <span>{agendamento.horario}</span>
                            </div>
                            <div className="flex items-center space-x-1">
                              {getPlataformaIcon(agendamento.plataforma)}
                              <span className="capitalize">{agendamento.plataforma}</span>
                            </div>
                            <div className="flex items-center space-x-1">
                              <Phone className="h-3 w-3" />
                              <span>{agendamento.telefone}</span>
                            </div>
                          </div>
                        </>
                      )}
                    </div>
                    
                    <div className="flex space-x-2">
                      {editingId === agendamento.id ? null : (
                        <Button variant="outline" size="sm" onClick={() => { setEditingId(agendamento.id); setEditForm(agendamento) }}>
                          Editar
                        </Button>
                      )}
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <Button variant="destructive" size="sm" onClick={() => setDeleting(agendamento)}>Excluir</Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>Excluir agendamento?</AlertDialogTitle>
                            <AlertDialogDescription>
                              Esta ação removerá o agendamento definitivamente.
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel onClick={() => setDeleting(null)}>Cancelar</AlertDialogCancel>
                            <AlertDialogAction onClick={async () => {
                              if (!deleting) return
                              try {
                                await agendaApi.delete(deleting.id)
                                toast.success('Agendamento excluído')
                                setDeleting(null)
                                setItems(items.filter(i => i.id !== agendamento.id))
                                window.dispatchEvent(new CustomEvent('agenda:updated'))
                              } catch {
                                toast.error('Falha ao excluir agendamento')
                              }
                            }}>Confirmar</AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    </div>
                  </div>
                </Card>
              ))}
              
              {agendamentosOrdenados.length === 0 && (
                <div className="text-center py-8">
                  <CalendarIcon className="h-12 w-12 text-muted-foreground mx-auto mb-2" />
                  <p className="text-muted-foreground">Nenhum agendamento encontrado</p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}