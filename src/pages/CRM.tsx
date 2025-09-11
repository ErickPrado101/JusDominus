import { useState, useMemo, useEffect } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import NovoLeadDialog from "@/components/CrmNovoLead"
import { 
  Plus, 
  Phone, 
  Calendar as CalendarIcon, 
  MessageCircle,
  Instagram,
  Globe,
  ChevronRight,
  Edit,
  Trash2,
  BarChart3,
  Users,
  Send,
  ExternalLink,
  FileText
} from "lucide-react"
import { DragDropContext, Droppable, Draggable, DropResult } from '@hello-pangea/dnd'
import { crm, agenda } from "@/lib/api"
import { toast } from "@/components/ui/sonner"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"

interface Lead {
  id: string
  nome: string
  telefone: string
  assunto: string
  plataforma: "whatsapp" | "instagram" | "site"
  dataEntrada: string
  status: "novo" | "contato" | "agendado" | "concluido"
  observacoes?: string
  descricao?: string
}

const mockLeads: Lead[] = [
  {
    id: "1",
    nome: "Maria Silva Santos",
    telefone: "(11) 99999-1234",
    assunto: "Divórcio consensual",
    plataforma: "whatsapp",
    dataEntrada: "2024-01-15T10:30:00",
    status: "novo",
    observacoes: "Cliente quer agilizar o processo. Tem toda documentação.",
    descricao: "Quer se divorciar amigavelmente e já tem todos os documentos organizados"
  },
  {
    id: "2",
    nome: "João Carlos Oliveira",
    telefone: "(11) 99999-5678",
    assunto: "Rescisão trabalhista",
    plataforma: "instagram",
    dataEntrada: "2024-01-14T14:20:00",
    status: "contato",
    descricao: "Foi demitido sem justa causa e quer saber sobre direitos trabalhistas"
  },
  {
    id: "3",
    nome: "Ana Paula Costa",
    telefone: "(11) 99999-9012",
    assunto: "Inventário",
    plataforma: "site",
    dataEntrada: "2024-01-13T16:45:00",
    status: "agendado",
    descricao: "Precisa fazer inventário após falecimento do pai, tem muitos bens envolvidos"
  },
  {
    id: "4",
    nome: "Carlos Eduardo",
    telefone: "(11) 99999-3456",
    assunto: "Pensão alimentícia",
    plataforma: "whatsapp",
    dataEntrada: "2024-01-12T09:15:00",
    status: "concluido",
    descricao: "Quer revisar valor da pensão alimentícia dos filhos menores"
  }
]

const kanbanColumns = [
  { id: "novo", titulo: "Novos Leads", cor: "info" },
  { id: "contato", titulo: "Em Contato", cor: "warning" },
  { id: "agendado", titulo: "Consultoria Marcada", cor: "success" },
  { id: "concluido", titulo: "Concluído", cor: "default" }
]

const getPlataformaIcon = (plataforma: string) => {
  switch (plataforma) {
    case "whatsapp": return <MessageCircle className="h-4 w-4" />
    case "instagram": return <Instagram className="h-4 w-4" />
    case "site": return <Globe className="h-4 w-4" />
    default: return <MessageCircle className="h-4 w-4" />
  }
}

const getPlataformaColor = (plataforma: string) => {
  switch (plataforma) {
    case "whatsapp": return "text-success"
    case "instagram": return "text-destructive"
    case "site": return "text-info"
    default: return "text-muted-foreground"
  }
}

export default function CRM() {
  const [leads, setLeads] = useState<Lead[]>([])
  const [selectedLead, setSelectedLead] = useState<Lead | null>(null)
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [isNovoLeadOpen, setIsNovoLeadOpen] = useState(false)
  const [isEditLeadOpen, setIsEditLeadOpen] = useState(false)
  const [isAgendarOpen, setIsAgendarOpen] = useState(false)
  const [editForm, setEditForm] = useState<Lead | null>(null)
  const [agendamentoForm, setAgendamentoForm] = useState({
    titulo: '',
    data_inicio: '',
    data_fim: '',
    observacoes: ''
  })

  const openLeadDetail = (lead: Lead) => {
    setSelectedLead(lead)
    setIsDialogOpen(true)
  }

  const moveLeadToStatus = (leadId: string, newStatus: Lead["status"]) => {
    setLeads(leads.map(lead => 
      lead.id === leadId ? { ...lead, status: newStatus } : lead
    ))
    setIsDialogOpen(false)
  }

  const formatDateTime = (dateString: string) => {
    const date = new Date(dateString)
    return {
      date: date.toLocaleDateString('pt-BR'),
      time: date.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
    }
  }

  const grouped = useMemo(() => (
    kanbanColumns.reduce((acc, col) => {
      acc[col.id] = leads.filter(l => l.status === col.id)
      return acc
    }, {} as Record<string, Lead[]>)
  ), [leads])

  const addLead = async (novoLead: Lead) => {
    try {
      // Persistir no backend
      await crm.leads.create({
        nome: novoLead.nome,
        telefone: novoLead.telefone,
        assunto: novoLead.assunto,
        plataforma: novoLead.plataforma,
        descricao: novoLead.descricao || "",
        observacoes: novoLead.observacoes || "",
      } as any)
      // Recarregar da API para garantir IDs reais
      const res = await crm.leads.list({ limit: 100 }) as any
      const rows = (res?.leads || []) as any[]
      const mapped: Lead[] = rows.map((r: any) => ({
        id: String(r.id),
        nome: r.nome,
        telefone: r.telefone,
        assunto: r.assunto,
        plataforma: r.plataforma,
        dataEntrada: r.data_entrada ? new Date(r.data_entrada).toISOString() : new Date().toISOString(),
        status: r.status,
        observacoes: r.observacoes,
        descricao: r.descricao,
      }))
      setLeads(mapped)
      toast.success('Lead adicionado com sucesso!')
    } catch (error) {
      toast.error('Erro ao criar lead')
    }
  }

  const deleteLead = async (leadId: string) => {
    if (!confirm('Tem certeza que deseja excluir este lead?')) return
    
    try {
      await crm.leads.delete(leadId)
      setLeads(leads.filter(lead => lead.id !== leadId))
      toast.success('Lead excluído com sucesso!')
    } catch (error) {
      console.error('Erro ao excluir lead:', error)
      toast.error('Erro ao excluir lead')
    }
  }

  const openEditLead = (lead: Lead) => {
    setEditForm(lead)
    setIsEditLeadOpen(true)
    setIsDialogOpen(false)
  }

  const handleEditLead = async () => {
    if (!editForm) return
    
    try {
      // Validar campos obrigatórios
      if (!editForm.nome.trim()) {
        toast.error('Nome é obrigatório')
        return
      }
      if (!editForm.telefone.trim()) {
        toast.error('Telefone é obrigatório')
        return
      }
      if (!editForm.assunto.trim()) {
        toast.error('Assunto é obrigatório')
        return
      }
      
      const updateData = {
        nome: editForm.nome.trim(),
        telefone: editForm.telefone.trim(),
        assunto: editForm.assunto.trim(),
        plataforma: editForm.plataforma,
        descricao: editForm.descricao?.trim() || '',
        observacoes: editForm.observacoes?.trim() || ''
      }
      
      const response = await crm.leads.update(editForm.id, updateData)
      
      if (response.success) {
        setLeads(leads.map(lead => 
          lead.id === editForm.id ? { ...lead, ...updateData } : lead
        ))
        
        setIsEditLeadOpen(false)
        setEditForm(null)
        toast.success('Lead atualizado com sucesso!')
      } else {
        toast.error('Erro ao atualizar lead')
      }
    } catch (error) {
      console.error('Erro ao atualizar lead:', error)
      toast.error('Erro ao atualizar lead')
    }
  }

  const openAgendarConsulta = (lead: Lead) => {
    setSelectedLead(lead)
    setAgendamentoForm({
      titulo: `Consultoria - ${lead.nome}`,
      data_inicio: '',
      data_fim: '',
      observacoes: lead.descricao || ''
    })
    setIsAgendarOpen(true)
    setIsDialogOpen(false)
  }

  const handleAgendarConsulta = async () => {
    if (!selectedLead) return
    
    try {
      const dataInicio = new Date(agendamentoForm.data_inicio)
      const dataFim = new Date(agendamentoForm.data_fim)
      
      // Validar se as datas foram preenchidas
      if (!agendamentoForm.data_inicio || !agendamentoForm.data_fim) {
        toast.error('Por favor, preencha as datas de início e fim')
        return
      }
      
      // Validar se a data de fim é posterior à data de início
      if (dataFim <= dataInicio) {
        toast.error('A data de fim deve ser posterior à data de início')
        return
      }
      
      const agendamentoData = {
        titulo: agendamentoForm.titulo || `Consultoria - ${selectedLead.nome}`,
        descricao: agendamentoForm.observacoes || selectedLead.descricao || '',
        data_inicio: dataInicio.toISOString(),
        data_fim: dataFim.toISOString(),
        tipo: 'consultoria' as const,
        observacoes: agendamentoForm.observacoes || '',
        status: 'agendado' as const
      }
      
      const response = await agenda.create(agendamentoData)
      
      if (response.success) {
        // Atualizar status do lead para agendado
        await crm.leads.update(selectedLead.id, { status: 'agendado' })
        
        setLeads(leads.map(lead => 
          lead.id === selectedLead.id ? { ...lead, status: 'agendado' } : lead
        ))
        
        setIsAgendarOpen(false)
        setAgendamentoForm({
          titulo: '',
          data_inicio: '',
          data_fim: '',
          observacoes: ''
        })
        toast.success('Consulta agendada com sucesso!')
      } else {
        toast.error('Erro ao agendar consulta')
      }
    } catch (error) {
      console.error('Erro ao agendar consulta:', error)
      toast.error('Erro ao agendar consulta')
    }
  }

  // Estatísticas dos leads
  const stats = useMemo(() => {
    const total = leads.length
    const porStatus = kanbanColumns.reduce((acc, col) => {
      acc[col.id] = leads.filter(l => l.status === col.id).length
      return acc
    }, {} as Record<string, number>)
    
    const porPlataforma = leads.reduce((acc, lead) => {
      acc[lead.plataforma] = (acc[lead.plataforma] || 0) + 1
      return acc
    }, {} as Record<string, number>)

    return {
      total,
      porStatus,
      porPlataforma,
      taxaConversao: total > 0 ? Math.round((porStatus.concluido / total) * 100) : 0
    }
  }, [leads])

  useEffect(() => {
    const load = async () => {
      try {
        const res = await crm.leads.list({ limit: 100 }) as any
        const rows = (res?.leads || []) as any[]
        const mapped: Lead[] = rows.map((r: any) => ({
          id: String(r.id),
          nome: r.nome,
          telefone: r.telefone,
          assunto: r.assunto,
          plataforma: r.plataforma,
          dataEntrada: r.data_entrada ? new Date(r.data_entrada).toISOString() : new Date().toISOString(),
          status: r.status,
          observacoes: r.observacoes,
          descricao: r.descricao,
        }))
        setLeads(mapped)
      } catch {
        setLeads([])
      }
    }
    load()
  }, [])

  const onDragEnd = (result: DropResult) => {
    const { destination, source, draggableId } = result
    if (!destination) return
    const sourceCol = source.droppableId
    const destCol = destination.droppableId
    if (sourceCol === destCol && source.index === destination.index) return
    const prevLeads = leads
    setLeads(prev => prev.map(l => l.id === draggableId ? { ...l, status: destCol as Lead['status'] } : l))
    // persistir no backend
    crm.leads.update(draggableId, { status: destCol as Lead['status'] } as Partial<Lead>)
      .then(() => toast.success('Lead atualizado'))
      .catch(() => {
        toast.error('Falha ao atualizar lead')
        setLeads(prevLeads)
      })
  }

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-foreground">CRM</h1>
          <p className="text-muted-foreground mt-1">
            Gerencie seus leads e oportunidades
          </p>
        </div>
        
        <Button className="bg-gradient-primary w-full sm:w-auto" onClick={() => setIsNovoLeadOpen(true)}>
          <Plus className="h-4 w-4 mr-2" />
          Novo Lead
        </Button>
      </div>

      {/* Estatísticas */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Total de Leads</p>
                <p className="text-2xl font-bold text-foreground">{stats.total}</p>
              </div>
              <Users className="h-8 w-8 text-primary" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Novos</p>
                <p className="text-2xl font-bold text-blue-600">{stats.porStatus.novo || 0}</p>
              </div>
              <Badge variant="secondary" className="text-xs">Novos</Badge>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Em Contato</p>
                <p className="text-2xl font-bold text-yellow-600">{stats.porStatus.contato || 0}</p>
              </div>
              <Badge variant="secondary" className="text-xs">Contato</Badge>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Taxa de Conversão</p>
                <p className="text-2xl font-bold text-green-600">{stats.taxaConversao}%</p>
              </div>
              <BarChart3 className="h-8 w-8 text-green-600" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Kanban Board */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 md:gap-6">
        {/* Mobile: Scroll horizontal */}
        <div className="md:hidden -mx-4 px-4">
          <DragDropContext onDragEnd={onDragEnd}>
            <div className="flex gap-4 pb-4 overflow-x-auto">
              {kanbanColumns.map((column) => {
                const columnLeads = grouped[column.id] || []
                return (
                  <div key={column.id} className="min-w-[280px] space-y-4">
                    <div className="flex items-center justify-between">
                      <h3 className="font-semibold text-foreground">{column.titulo}</h3>
                      <Badge variant="secondary" className="text-xs">{columnLeads.length}</Badge>
                    </div>
                    <Droppable droppableId={column.id}>
                      {(provided) => (
                        <div ref={provided.innerRef} {...provided.droppableProps} className="space-y-3">
                          {columnLeads.map((lead, index) => {
                            const datetime = formatDateTime(lead.dataEntrada)
                            return (
                              <Draggable draggableId={lead.id} index={index} key={lead.id}>
                                {(drag) => (
                                  <Card ref={drag.innerRef} {...drag.draggableProps} {...drag.dragHandleProps} className="cursor-pointer hover:shadow-elevated transition-shadow bg-gradient-card" onClick={() => openLeadDetail(lead)}>
                                    <CardContent className="p-3">
                                      <div className="space-y-2">
                                        <div className="flex items-start justify-between">
                                          <h4 className="font-medium text-sm text-foreground line-clamp-1">{lead.nome}</h4>
                                          <div className={`${getPlataformaColor(lead.plataforma)} flex-shrink-0`}>{getPlataformaIcon(lead.plataforma)}</div>
                                        </div>
                                        <p className="text-xs text-muted-foreground line-clamp-2">{lead.descricao || lead.assunto}</p>
                                        <div className="flex items-center justify-between text-xs text-muted-foreground">
                                          <span>{datetime.date}</span>
                                          <span>{datetime.time}</span>
                                        </div>
                                      </div>
                                    </CardContent>
                                  </Card>
                                )}
                              </Draggable>
                            )
                          })}
                          {provided.placeholder}
                          {columnLeads.length === 0 && (
                            <div className="text-center py-6 text-muted-foreground"><p className="text-sm">Nenhum lead</p></div>
                          )}
                        </div>
                      )}
                    </Droppable>
                  </div>
                )
              })}
            </div>
          </DragDropContext>
        </div>

        {/* Desktop: Grid layout */}
        <div className="hidden md:contents">
          <DragDropContext onDragEnd={onDragEnd}>
            {kanbanColumns.map((column) => {
              const columnLeads = grouped[column.id]
              return (
                <div key={column.id} className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="font-semibold text-foreground">{column.titulo}</h3>
                    <Badge variant="secondary" className="text-xs">{columnLeads.length}</Badge>
                  </div>
                  <Droppable droppableId={column.id}>
                    {(provided) => (
                      <div ref={provided.innerRef} {...provided.droppableProps} className="space-y-3">
                        {columnLeads.map((lead, index) => {
                          const datetime = formatDateTime(lead.dataEntrada)
                          return (
                            <Draggable draggableId={lead.id} index={index} key={lead.id}>
                              {(drag) => (
                                <Card ref={drag.innerRef} {...drag.draggableProps} {...drag.dragHandleProps} className="cursor-pointer hover:shadow-elevated transition-shadow bg-gradient-card" onClick={() => openLeadDetail(lead)}>
                                  <CardContent className="p-4">
                                    <div className="space-y-3">
                                      <div className="flex items-start justify-between">
                                        <h4 className="font-medium text-sm text-foreground line-clamp-1">{lead.nome}</h4>
                                        <div className={`${getPlataformaColor(lead.plataforma)}`}>{getPlataformaIcon(lead.plataforma)}</div>
                                      </div>
                                      <p className="text-xs text-muted-foreground line-clamp-2">{lead.descricao || lead.assunto}</p>
                                      <div className="flex items-center justify-between text-xs text-muted-foreground">
                                        <span>{datetime.date}</span>
                                        <span>{datetime.time}</span>
                                      </div>
                                    </div>
                                  </CardContent>
                                </Card>
                              )}
                            </Draggable>
                          )
                        })}
                        {provided.placeholder}
                        {columnLeads.length === 0 && (
                          <div className="text-center py-8 text-muted-foreground"><p className="text-sm">Nenhum lead</p></div>
                        )}
                      </div>
                    )}
                  </Droppable>
                </div>
              )
            })}
          </DragDropContext>
        </div>
      </div>

      {/* Lead Detail Dialog */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center space-x-2">
              <span>Detalhes do Lead</span>
              {selectedLead && (
                <div className={`${getPlataformaColor(selectedLead.plataforma)}`}>
                  {getPlataformaIcon(selectedLead.plataforma)}
                </div>
              )}
            </DialogTitle>
          </DialogHeader>
          
          {selectedLead && (
            <div className="space-y-6">
              {/* Informações Básicas */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium text-muted-foreground">Nome</label>
                  <p className="text-foreground">{selectedLead.nome}</p>
                </div>
                
                <div>
                  <label className="text-sm font-medium text-muted-foreground">Telefone</label>
                  <div className="flex items-center space-x-2">
                    <Phone className="h-4 w-4 text-muted-foreground" />
                    <p className="text-foreground">{selectedLead.telefone}</p>
                  </div>
                </div>
                
                <div>
                  <label className="text-sm font-medium text-muted-foreground">Assunto</label>
                  <p className="text-foreground">{selectedLead.assunto}</p>
                </div>
                
                <div>
                  <label className="text-sm font-medium text-muted-foreground">Data de Entrada</label>
                  <div className="flex items-center space-x-2">
                    <CalendarIcon className="h-4 w-4 text-muted-foreground" />
                    <p className="text-foreground">
                      {formatDateTime(selectedLead.dataEntrada).date} às {formatDateTime(selectedLead.dataEntrada).time}
                    </p>
                  </div>
                </div>
              </div>
              
              {/* Observações */}
              {selectedLead.observacoes && (
                <div>
                  <label className="text-sm font-medium text-muted-foreground">Observações</label>
                  <p className="text-foreground mt-1 p-3 bg-accent rounded-lg">
                    {selectedLead.observacoes}
                  </p>
                 </div>
               )}

               {/* Descrição */}
               {selectedLead.descricao && (
                 <div>
                   <label className="text-sm font-medium text-muted-foreground">Descrição do Problema</label>
                   <p className="text-foreground mt-1 p-3 bg-accent rounded-lg">
                     {selectedLead.descricao}
                   </p>
                 </div>
               )}
               
               {/* Ações */}
              <div className="space-y-4">
                <div>
                  <label className="text-sm font-medium text-muted-foreground mb-2 block">
                    Mover para
                  </label>
                  <div className="flex space-x-2">
                    {kanbanColumns
                      .filter(col => col.id !== selectedLead.status)
                      .map((column) => (
                        <Button
                          key={column.id}
                          variant="outline"
                          size="sm"
                          onClick={() => moveLeadToStatus(selectedLead.id, column.id as Lead["status"])}
                        >
                          {column.titulo}
                          <ChevronRight className="h-4 w-4 ml-1" />
                        </Button>
                      ))
                    }
                  </div>
                </div>
                
                <div className="space-y-3">
                  {/* Botões principais */}
                  <div className="flex space-x-2">
                    <Button 
                      variant="outline" 
                      className="flex-1"
                      onClick={() => openEditLead(selectedLead)}
                    >
                      <Edit className="h-4 w-4 mr-2" />
                      Editar
                    </Button>
                    <Button 
                      className="flex-1 bg-gradient-primary"
                      onClick={() => openAgendarConsulta(selectedLead)}
                    >
                      <CalendarIcon className="h-4 w-4 mr-2" />
                      Agendar Consultoria
                    </Button>
                    <Button 
                      variant="destructive" 
                      onClick={() => {
                        deleteLead(selectedLead.id)
                        setIsDialogOpen(false)
                      }}
                    >
                      <Trash2 className="h-4 w-4 mr-2" />
                      Excluir
                    </Button>
                  </div>
                  
                  {/* Botões de integração */}
                  <div className="flex space-x-2">
                    <Button 
                      variant="outline" 
                      size="sm"
                      className="flex-1"
                      onClick={() => {
                        // Abrir WhatsApp Web com o número do lead
                        const phoneNumber = selectedLead.telefone.replace(/\D/g, '')
                        window.open(`https://web.whatsapp.com/send?phone=55${phoneNumber}`, '_blank')
                      }}
                    >
                      <MessageCircle className="h-4 w-4 mr-2" />
                      WhatsApp Web
                    </Button>
                    <Button 
                      variant="outline" 
                      size="sm"
                      className="flex-1"
                      onClick={() => {
                        // Enviar dados do lead para n8n
                        const n8nData = {
                          lead_id: selectedLead.id,
                          nome: selectedLead.nome,
                          telefone: selectedLead.telefone,
                          assunto: selectedLead.assunto,
                          plataforma: selectedLead.plataforma,
                          descricao: selectedLead.descricao,
                          status: selectedLead.status,
                          data_entrada: selectedLead.dataEntrada
                        }
                        
                        // Simular envio para n8n (implementar webhook real)
                        console.log('Enviando dados para n8n:', n8nData)
                        toast.success('Dados enviados para n8n')
                      }}
                    >
                      <Send className="h-4 w-4 mr-2" />
                      Enviar para n8n
                    </Button>
                  </div>
                  
                  {/* Botão de documentos */}
                  <div className="flex space-x-2">
                    <Button 
                      variant="outline" 
                      size="sm"
                      className="flex-1"
                      onClick={() => {
                        // Simular visualização de documentos
                        toast.info('Funcionalidade de documentos em desenvolvimento')
                      }}
                    >
                      <FileText className="h-4 w-4 mr-2" />
                      Ver Documentos
                    </Button>
                    <Button 
                      variant="outline" 
                      size="sm"
                      className="flex-1"
                      onClick={() => {
                        // Simular upload de documentos
                        toast.info('Funcionalidade de upload em desenvolvimento')
                      }}
                    >
                      <Plus className="h-4 w-4 mr-2" />
                      Enviar Documento
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Novo Lead Dialog */}
      <NovoLeadDialog
        open={isNovoLeadOpen}
        onOpenChange={setIsNovoLeadOpen}
        onAddLead={addLead}
      />

      {/* Editar Lead Dialog */}
      <Dialog open={isEditLeadOpen} onOpenChange={setIsEditLeadOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Editar Lead</DialogTitle>
          </DialogHeader>
          
          {editForm && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="edit-nome">Nome</Label>
                  <Input
                    id="edit-nome"
                    value={editForm.nome}
                    onChange={(e) => setEditForm({...editForm, nome: e.target.value})}
                  />
                </div>
                
                <div>
                  <Label htmlFor="edit-telefone">Telefone</Label>
                  <Input
                    id="edit-telefone"
                    value={editForm.telefone}
                    onChange={(e) => setEditForm({...editForm, telefone: e.target.value})}
                  />
                </div>
              </div>
              
              <div>
                <Label htmlFor="edit-assunto">Assunto</Label>
                <Input
                  id="edit-assunto"
                  value={editForm.assunto}
                  onChange={(e) => setEditForm({...editForm, assunto: e.target.value})}
                />
              </div>
              
              <div>
                <Label htmlFor="edit-plataforma">Plataforma</Label>
                <Select 
                  value={editForm.plataforma} 
                  onValueChange={(value: 'whatsapp' | 'instagram' | 'site') => 
                    setEditForm({...editForm, plataforma: value})
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="whatsapp">WhatsApp</SelectItem>
                    <SelectItem value="instagram">Instagram</SelectItem>
                    <SelectItem value="site">Site</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              
              <div>
                <Label htmlFor="edit-descricao">Descrição</Label>
                <Textarea
                  id="edit-descricao"
                  value={editForm.descricao || ''}
                  onChange={(e) => setEditForm({...editForm, descricao: e.target.value})}
                />
              </div>
              
              <div>
                <Label htmlFor="edit-observacoes">Observações</Label>
                <Textarea
                  id="edit-observacoes"
                  value={editForm.observacoes || ''}
                  onChange={(e) => setEditForm({...editForm, observacoes: e.target.value})}
                />
              </div>
              
              <div className="flex space-x-2">
                <Button variant="outline" onClick={() => setIsEditLeadOpen(false)}>
                  Cancelar
                </Button>
                <Button onClick={handleEditLead} className="bg-gradient-primary">
                  Salvar Alterações
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Agendar Consulta Dialog */}
      <Dialog open={isAgendarOpen} onOpenChange={setIsAgendarOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Agendar Consultoria</DialogTitle>
            {selectedLead && (
              <p className="text-muted-foreground">Cliente: {selectedLead.nome}</p>
            )}
          </DialogHeader>
          
          <div className="space-y-4">
            <div>
              <Label htmlFor="agendamento-titulo">Título</Label>
              <Input
                id="agendamento-titulo"
                value={agendamentoForm.titulo}
                onChange={(e) => setAgendamentoForm({...agendamentoForm, titulo: e.target.value})}
              />
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="agendamento-inicio">Data/Hora Início</Label>
                <Input
                  id="agendamento-inicio"
                  type="datetime-local"
                  value={agendamentoForm.data_inicio}
                  onChange={(e) => setAgendamentoForm({...agendamentoForm, data_inicio: e.target.value})}
                />
              </div>
              
              <div>
                <Label htmlFor="agendamento-fim">Data/Hora Fim</Label>
                <Input
                  id="agendamento-fim"
                  type="datetime-local"
                  value={agendamentoForm.data_fim}
                  onChange={(e) => setAgendamentoForm({...agendamentoForm, data_fim: e.target.value})}
                />
              </div>
            </div>
            
            <div>
              <Label htmlFor="agendamento-observacoes">Observações</Label>
              <Textarea
                id="agendamento-observacoes"
                value={agendamentoForm.observacoes}
                onChange={(e) => setAgendamentoForm({...agendamentoForm, observacoes: e.target.value})}
              />
            </div>
            
            <div className="flex space-x-2">
              <Button variant="outline" onClick={() => setIsAgendarOpen(false)}>
                Cancelar
              </Button>
              <Button onClick={handleAgendarConsulta} className="bg-gradient-primary">
                <CalendarIcon className="h-4 w-4 mr-2" />
                Agendar Consultoria
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}